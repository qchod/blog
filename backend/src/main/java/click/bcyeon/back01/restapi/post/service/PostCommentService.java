package click.bcyeon.back01.restapi.post.service;

import click.bcyeon.back01.restapi.post.dto.PostCommentDto;
import click.bcyeon.back01.restapi.post.mapper.PostCommentMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PostCommentService {

    @Autowired
    private PostCommentMapper postCommentMapper;

    public List<PostCommentDto> getComments(int postId) {
        return postCommentMapper.selectCommentsByPostId(postId);
    }

    /** 삭제되지 않은 댓글 1건 (비밀번호 포함, 내부 검증용) */
    public PostCommentDto getComment(long id) {
        return postCommentMapper.selectCommentById(id);
    }

    public PostCommentDto addComment(PostCommentDto dto) {
        postCommentMapper.insertComment(dto);
        return dto;
    }

    public boolean isPasswordValid(PostCommentDto comment, String password) {
        return comment != null
                && password != null && !password.isEmpty()
                && password.equals(comment.getPassword());
    }

    public void deleteComment(long id) {
        postCommentMapper.deleteComment(id);
    }
}
