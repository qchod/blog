package click.bcyeon.back01.restapi.post.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.util.Date;

@Data
public class PostCommentDto {
    private long id;
    private int postId;
    private String nickname;
    private String password;
    private String content;
    @JsonProperty("isAdmin")
    private boolean isAdmin;
    private Date createdAt;
}
