package click.bcyeon.back01.restapi.post.dto;

import lombok.Data;

import java.util.Date;

@Data
public class PostFileDto {
    private int id;
    private Integer postId; // 업로드 직후 게시글에 연결되기 전에는 null
    private String originalName;
    private String savedName;
    private String fileType;
    private String fileUrl;
    private Long fileSize;
    private Date createdAt;
}
