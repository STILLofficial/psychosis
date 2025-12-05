package com.wearepsychopaths.web.domain;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter @Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MovieInfo {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(columnDefinition = "TEXT")
    private String posterImage; 

    @Column(columnDefinition = "TEXT")
    private String directorNote;
    
    @Column(columnDefinition = "TEXT")
    private String logline;
}
