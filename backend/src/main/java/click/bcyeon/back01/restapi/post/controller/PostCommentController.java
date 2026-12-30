package click.bcyeon.back01.restapi.post.controller;

import click.bcyeon.back01.restapi.post.dto.PostCommentDto;
import click.bcyeon.back01.restapi.post.service.PostCommentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
    public ResponseEntity<PostCommentDto> addComment(@PathVariable int postId,
                                                     @RequestBody PostCommentDto dto) {
        dto.setPostId(postId);
        return ResponseEntity.ok(postCommentService.addComment(dto));
    }

    @PostMapping("/delete")
    public ResponseEntity<?> deleteComment(@PathVariable int postId,
                                           @RequestBody PostCommentDto dto) {
        if (dto.isAdmin() || postCommentService.isPasswordValid(dto.getId(), dto.getPassword())) {
            postCommentService.deleteComment(dto.getId());
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Incorrect password.");
    }
}
