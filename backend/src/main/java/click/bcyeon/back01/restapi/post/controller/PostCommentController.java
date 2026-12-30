package click.bcyeon.back01.restapi.post.controller;

import click.bcyeon.back01.restapi.post.dto.PostCommentDto;
import click.bcyeon.back01.restapi.post.service.PostCommentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RequestMapping("/api/post/{postId}/comment")
@RestController
@RequiredArgsConstructor
public class PostCommentController {

    private final PostCommentService postCommentService;

    @GetMapping("/list")
    public ResponseEntity<List<PostCommentDto>> getComments(@PathVariable int postId) {
        return ResponseEntity.ok(postCommentService.getComments(postId));
    }

    @PostMapping("/input")
    public ResponseEntity<?> addComment(@PathVariable int postId,
                                        @RequestBody PostCommentDto dto,
                                        Authentication authentication) {
        dto.setPostId(postId);
        // 관리자 여부는 클라이언트가 보낸 값이 아니라 로그인 세션으로 판단
        boolean admin = isAdmin(authentication);
        dto.setAdmin(admin);
        if (admin) {
            dto.setNickname("Admin");
            dto.setPassword(null);
        } else if (isBlank(dto.getNickname()) || isBlank(dto.getPassword())) {
            return ResponseEntity.badRequest().body("Nickname and password are required.");
        }
        if (isBlank(dto.getContent())) {
            return ResponseEntity.badRequest().body("Content is required.");
        }
        PostCommentDto saved = postCommentService.addComment(dto);
        saved.setPassword(null);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/delete")
    public ResponseEntity<?> deleteComment(@PathVariable int postId,
                                           @RequestBody PostCommentDto dto,
                                           Authentication authentication) {
        PostCommentDto comment = postCommentService.getComment(dto.getId());
        if (comment == null || comment.getPostId() != postId) {
            return ResponseEntity.notFound().build();
        }

        boolean allowed;
        if (isAdmin(authentication)) {
            allowed = true; // 관리자는 모든 댓글 삭제 가능
        } else if (comment.isAdmin()) {
            allowed = false; // 관리자 댓글은 관리자만 삭제 가능
        } else {
            allowed = postCommentService.isPasswordValid(comment, dto.getPassword());
        }

        if (!allowed) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Incorrect password.");
        }
        postCommentService.deleteComment(comment.getId());
        return ResponseEntity.ok().build();
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication != null
                && authentication.isAuthenticated()
                && authentication.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
