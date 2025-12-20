package com.wearepsychopaths.web.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "archive")
public class Archive {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private ArchiveType archiveType;

    private String title;

    @Column(columnDefinition = "TEXT")
    private String content;

    private LocalDate date;

    @Column(columnDefinition = "TEXT")
    private String imageUrl;
    
    private String videoUrl;

    private String person; 

    public enum ArchiveType {
        TIMELINE, GALLERY, VIDEO
    }
}
