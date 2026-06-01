package com.cargoair.sms.support.repository;

import com.cargoair.sms.support.domain.AttachmentEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.time.LocalDateTime;

public interface AttachmentRepository extends JpaRepository<AttachmentEntity, Long> {

    Optional<AttachmentEntity> findByAttachmentNo(String attachmentNo);

    Optional<AttachmentEntity> findByFileKeyAndDeletedFlag(String fileKey, int deletedFlag);

    List<AttachmentEntity> findByFileKeyInAndDeletedFlag(Collection<String> fileKeys, int deletedFlag);

    @Query("""
            select attachment
            from AttachmentEntity attachment
            where lower(attachment.fileKey) = lower(:fileKey)
              and attachment.deletedFlag = :deletedFlag
            """)
    Optional<AttachmentEntity> findByFileKeyIgnoreCaseAndDeletedFlag(@Param("fileKey") String fileKey,
                                                                     @Param("deletedFlag") int deletedFlag);

    @Query("""
            select lower(attachment.fileKey)
            from AttachmentEntity attachment
            where lower(attachment.fileKey) in :fileKeys
              and attachment.deletedFlag = :deletedFlag
            """)
    List<String> findExistingFileKeysIgnoreCase(@Param("fileKeys") Collection<String> fileKeys,
                                                @Param("deletedFlag") int deletedFlag);

    @Query("""
            select attachment
            from AttachmentEntity attachment
            where attachment.ownerType = :ownerType
              and attachment.ownerNo = :ownerNo
              and attachment.deletedFlag = :deletedFlag
              and (
                    attachment.status = 'CONFIRMED'
                    or (attachment.status = 'DRAFT' and attachment.uploadedBy = :currentUserId)
                  )
            order by attachment.uploadedAt desc
            """)
    List<AttachmentEntity> findVisibleByOwnerAndUploader(@Param("ownerType") String ownerType,
                                                         @Param("ownerNo") String ownerNo,
                                                         @Param("currentUserId") Long currentUserId,
                                                         @Param("deletedFlag") int deletedFlag);

    List<AttachmentEntity> findByAttachmentNoInAndDeletedFlag(List<String> attachmentNos, int deletedFlag);

    List<AttachmentEntity> findByStatusAndDeletedFlagAndUploadedAtBeforeOrderByUploadedAtAsc(
            String status,
            int deletedFlag,
            LocalDateTime uploadedAt);

    List<AttachmentEntity> findByStatusAndDeletedFlagOrderByUpdatedAtAsc(String status, int deletedFlag);

    List<AttachmentEntity> findByOwnerTypeAndOwnerNoAndStageAndStatusAndUploadedByAndDeletedFlagOrderByUploadedAtAsc(
            String ownerType,
            String ownerNo,
            String stage,
            String status,
            Long uploadedBy,
            int deletedFlag);
}
