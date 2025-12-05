package com.wearepsychopaths.web.domain;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter @Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "timeline")
public class Timeline {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String year;
    
    @Column(columnDefinition = "TEXT")
    private String content;

    @Enumerated(EnumType.STRING)
    private PersonType person;

    public enum PersonType {
        JUEUN, MOM
    }
}
