package click.bcyeon.back01.restapi.post.service;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 드래그앤드롭으로 업로드했지만 게시글이 저장되지 않아 남은 첨부파일을 매일 정리한다.
 */
@Component
@RequiredArgsConstructor
public class PostFileCleanupTask {

    private static final Logger log = LoggerFactory.getLogger(PostFileCleanupTask.class);

    private final PostService postService;

    @Scheduled(cron = "0 0 4 * * *")
    public void cleanUpOrphanAttachments() {
        try {
            int count = postService.cleanUpOrphanAttachments();
            if (count > 0) log.info("Removed {} orphan attachment(s).", count);
        } catch (Exception e) {
            log.error("Failed to clean up orphan attachments: {}", e.getMessage());
        }
    }
}
