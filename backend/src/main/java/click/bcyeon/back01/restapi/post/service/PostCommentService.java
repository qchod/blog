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

    public PostCommentDto addComment(PostCommentDto dto) {
        postCommentMapper.insertComment(dto);
        return dto;
    }

    public boolean isPasswordValid(long id, String password) {
        PostCommentDto comment = postCommentMapper.selectCommentById(id);
        return comment != null && password != null && password.equals(comment.getPassword());
    }

    public void deleteComment(long id) {
        postCommentMapper.deleteComment(id);
    }
}
