package click.bcyeon.back01.restapi.post.service;

import click.bcyeon.back01.restapi.post.dto.*;
import click.bcyeon.back01.restapi.post.mapper.PostMapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class PostService {

    @Autowired
    private PostMapper postMapper;

    @Autowired
    private ObjectMapper objectMapper;

    @Value("${file.upload.image-path}")
    private String imagePath;

    @Value("${file.upload.attachment-path}")
    private String attachmentPath;

    public String uploadImage(MultipartFile file) throws IOException {
        String savedName = UUID.randomUUID() + getExtension(file.getOriginalFilename());
        File dest = new File(imagePath + File.separator + savedName);
        dest.getParentFile().mkdirs();
        file.transferTo(dest);
        return "/files/post/images/" + savedName;
    }

    /**
     * 첨부파일(압축 파일) 업로드. 게시글 저장 전에 먼저 서버에 저장하고,
     * 게시글에 연결되기 전까지는 post_id 가 null 인 상태로 둔다.
     */
    public PostFileDto uploadAttachment(MultipartFile file) throws IOException {
        String originalName = file.getOriginalFilename();
        if (file.isEmpty() || !isArchiveFile(originalName)) {
            throw new IllegalArgumentException("Only archive files are allowed.");
        }

        String savedName = UUID.randomUUID() + getExtension(originalName);
        File dest = new File(attachmentPath + File.separator + savedName);
        dest.getParentFile().mkdirs();
        file.transferTo(dest);

        PostFileDto fileDto = new PostFileDto();
        fileDto.setOriginalName(originalName);
        fileDto.setSavedName(savedName);
        fileDto.setFileType("attachment");
        fileDto.setFileUrl("/files/post/attachments/" + savedName);
        fileDto.setFileSize(file.getSize());
        try {
            postMapper.insertPostFile(fileDto);
        } catch (RuntimeException e) {
            dest.delete();
            throw e;
        }
        return fileDto;
    }

    /** 아직 게시글에 연결되지 않은 첨부파일만 삭제 가능. 삭제했으면 true. */
    public boolean deleteUnattachedFile(int fileId) {
        PostFileDto file = postMapper.selectPostFile(fileId);
        if (file == null || file.getPostId() != null || !"attachment".equals(file.getFileType())) {
            return false;
        }
        removeFile(file);
        return true;
    }

    /** 게시글에 연결된 첨부파일만 다운로드 대상. */
    public PostFileDto getDownloadableFile(int fileId) {
        PostFileDto file = postMapper.selectPostFile(fileId);
        if (file == null || file.getPostId() == null || !"attachment".equals(file.getFileType())) {
            return null;
        }
        return file;
    }

    public File getAttachmentFile(PostFileDto file) {
        return new File(attachmentPath + File.separator + file.getSavedName());
    }

    /** 업로드 후 24시간 동안 게시글에 연결되지 않은 첨부파일 정리. 정리한 개수 반환. */
    public int cleanUpOrphanAttachments() {
        List<PostFileDto> orphans = postMapper.selectOrphanAttachments();
        orphans.forEach(this::removeFile);
        return orphans.size();
    }

    @Transactional
    public PostDto savePost(PostDto postDto, List<Integer> attachmentIds) {
        postMapper.insertPost(postDto);

        // content 내 이미지 기록
        for (String url : extractAllImageUrls(postDto.getContent())) {
            String savedName = url.substring(url.lastIndexOf("/") + 1);
            PostFileDto fileDto = new PostFileDto();
            fileDto.setPostId(postDto.getId());
            fileDto.setOriginalName(savedName);
            fileDto.setSavedName(savedName);
            fileDto.setFileType("image");
            fileDto.setFileUrl(url);
            File imageFile = new File(imagePath + File.separator + savedName);
            if (imageFile.isFile()) fileDto.setFileSize(imageFile.length());
            postMapper.insertPostFile(fileDto);
        }

        // 미리 업로드된 첨부파일을 게시글에 연결
        if (attachmentIds != null && !attachmentIds.isEmpty()) {
            postMapper.attachFilesToPost(postDto.getId(), attachmentIds);
        }

        postDto.setFiles(postMapper.selectPostFiles(postDto.getId()).stream()
                .filter(f -> "attachment".equals(f.getFileType()))
                .toList());
        return postDto;
    }

    private void removeFile(PostFileDto file) {
        String dir = "image".equals(file.getFileType()) ? imagePath : attachmentPath;
        new File(dir + File.separator + file.getSavedName()).delete();
        postMapper.deletePostFile(file.getId());
    }

    private static final List<String> ARCHIVE_EXTENSIONS = List.of(
            ".zip", ".7z", ".rar", ".tar", ".gz", ".tgz", ".bz2", ".tbz2", ".xz", ".txz", ".alz", ".egg"
    );

    private boolean isArchiveFile(String filename) {
        if (filename == null) return false;
        String lower = filename.toLowerCase();
        return ARCHIVE_EXTENSIONS.stream().anyMatch(lower::endsWith);
    }

    public PostDto getPost(int id) {
        PostDto post = postMapper.selectPost(id);
        if (post == null) return null;
        List<PostFileDto> attachments = postMapper.selectPostFiles(id).stream()
                .filter(f -> "attachment".equals(f.getFileType()))
                .toList();
        post.setFiles(attachments);
        return post;
    }

    @Transactional
    public void deletePost(int id) {
        List<PostFileDto> files = postMapper.selectPostFiles(id);
        for (PostFileDto file : files) {
            String dir = "image".equals(file.getFileType()) ? imagePath : attachmentPath;
            new File(dir + File.separator + file.getSavedName()).delete();
        }
        postMapper.deletePostFiles(id);
        postMapper.softDeletePost(id);
    }

    public PostListResponse getPostList(int lastId, int size) {
        List<PostListRawDto> raw = postMapper.selectPostList(lastId, size + 1);
        boolean hasNext = raw.size() > size;
        if (hasNext) raw = raw.subList(0, size);

        List<PostListItemDto> posts = raw.stream().map(r -> {
            PostListItemDto item = new PostListItemDto();
            item.setId(r.getId());
            item.setTitle(r.getTitle());
            item.setSummary(extractSummary(r.getContent()));
            item.setCreatedAt(r.getCreatedAt());
            item.setThumbnailUrl(extractThumbnail(r.getContent()));
            return item;
        }).toList();

        return new PostListResponse(posts, hasNext);
    }

    private List<String> extractAllImageUrls(String content) {
        List<String> urls = new ArrayList<>();
        if (content == null || content.isBlank()) return urls;
        try {
            collectImages(objectMapper.readTree(content), urls);
        } catch (Exception ignored) {}
        return urls;
    }

    private void collectImages(JsonNode node, List<String> urls) {
        if (node.isObject()) {
            if ("image".equals(node.path("type").asText()) && node.has("src")) {
                urls.add(node.path("src").asText());
            }
            for (JsonNode child : node) collectImages(child, urls);
        } else if (node.isArray()) {
            for (JsonNode child : node) collectImages(child, urls);
        }
    }

    private String extractThumbnail(String content) {
        List<String> urls = extractAllImageUrls(content);
        return urls.isEmpty() ? null : urls.get(0);
    }

    private String extractSummary(String content) {
        if (content == null || content.isBlank()) return null;
        try {
            StringBuilder sb = new StringBuilder();
            collectText(objectMapper.readTree(content), sb);
            String text = sb.toString().trim();
            return text.isEmpty() ? null : text;
        } catch (Exception ignored) {
            return null;
        }
    }

    private void collectText(JsonNode node, StringBuilder sb) {
        if (node.isObject()) {
            if ("text".equals(node.path("type").asText()) && node.has("text")) {
                String text = node.path("text").asText();
                if (!text.isBlank()) {
                    if (sb.length() > 0) sb.append(" ");
                    sb.append(text);
                }
            }
            for (JsonNode child : node) collectText(child, sb);
        } else if (node.isArray()) {
            for (JsonNode child : node) collectText(child, sb);
        }
    }

    private String getExtension(String filename) {
        if (filename == null || !filename.contains(".")) return "";
        return filename.substring(filename.lastIndexOf("."));
    }
}
