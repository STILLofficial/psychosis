package com.wearepsychopaths.web.domain;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter @Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "bookmark", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"diary_id", "guest_id"})
})
public class Bookmark {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "diary_id")
    private Diary diary;

    @Column(name = "guest_id", nullable = false)
    private String guestId;
}
