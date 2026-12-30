package click.bcyeon.back01;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication
public class Back01Application {

	public static void main(String[] args) {
		SpringApplication.run(Back01Application.class, args);
	}

}
