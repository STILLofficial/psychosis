package com.wearepsychopaths.web.repository;
import com.wearepsychopaths.web.domain.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
public interface CommentRepository extends JpaRepository<Comment, Long> {}
