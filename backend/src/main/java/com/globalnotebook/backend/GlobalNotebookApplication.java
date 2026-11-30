package com.globalnotebook.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class GlobalNotebookApplication {

    public static void main(String[] args) {
        SpringApplication.run(GlobalNotebookApplication.class, args);
    }
}
