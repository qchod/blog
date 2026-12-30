package click.bcyeon.back01.restapi.post.controller;

import click.bcyeon.back01.restapi.post.dto.PostDto;
import click.bcyeon.back01.restapi.post.dto.PostFileDto;
import click.bcyeon.back01.restapi.post.dto.PostListResponse;
import click.bcyeon.back01.restapi.post.service.PostService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RequestMapping("/api/post")
@RestController
@RequiredArgsConstructor
public class PostController {

    private final PostService postService;

    @PostMapping("/upload/image")
    public ResponseEntity<Map<String, String>> uploadImage(@RequestParam("file") MultipartFile file) {
        try {
            String url = postService.uploadImage(file);
            return ResponseEntity.ok(Map.of("url", url));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<PostDto> getPost(@PathVariable int id) {
        PostDto post = postService.getPost(id);
        return post != null ? ResponseEntity.ok(post) : ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePost(@PathVariable int id) {
        postService.deletePost(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/list")
    public ResponseEntity<PostListResponse> getPostList(
            @RequestParam(defaultValue = "0") int lastId,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(postService.getPostList(lastId, size));
    }

    @PostMapping("/save")
    public ResponseEntity<PostDto> savePost(
            @RequestParam("title") String title,
            @RequestParam("content") String content,
            @RequestParam(value = "attachmentIds", required = false) List<Integer> attachmentIds) {
        PostDto postDto = new PostDto();
        postDto.setTitle(title);
        postDto.setContent(content);
        return ResponseEntity.ok(postService.savePost(postDto, attachmentIds));
    }

    @PostMapping("/upload/attachment")
    public ResponseEntity<?> uploadAttachment(@RequestParam("file") MultipartFile file) {
        try {
            return ResponseEntity.ok(postService.uploadAttachment(file));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (IOException e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @DeleteMapping("/file/{fileId}")
    public ResponseEntity<Void> deleteAttachment(@PathVariable int fileId) {
        return postService.deleteUnattachedFile(fileId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    @GetMapping("/file/{fileId}/download")
    public ResponseEntity<Resource> downloadAttachment(@PathVariable int fileId) {
        PostFileDto file = postService.getDownloadableFile(fileId);
        if (file == null) return ResponseEntity.notFound().build();

        File diskFile = postService.getAttachmentFile(file);
        if (!diskFile.isFile()) return ResponseEntity.notFound().build();

        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(file.getOriginalName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .contentLength(diskFile.length())
                .body(new FileSystemResource(diskFile));
    }
}
