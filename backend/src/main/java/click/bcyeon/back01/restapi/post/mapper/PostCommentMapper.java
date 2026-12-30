package click.bcyeon.back01.restapi.post.mapper;

import click.bcyeon.back01.restapi.post.dto.PostCommentDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface PostCommentMapper {

    List<PostCommentDto> selectCommentsByPostId(int postId);

    void insertComment(PostCommentDto dto);

    PostCommentDto selectCommentById(long id);

    void deleteComment(long id);
}
