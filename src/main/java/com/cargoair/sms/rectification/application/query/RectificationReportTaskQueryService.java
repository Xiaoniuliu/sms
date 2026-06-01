package com.cargoair.sms.rectification.application.query;

import com.cargoair.sms.rectification.application.RectificationReportTaskQueryPort;
import com.cargoair.sms.rectification.application.policy.RectificationSourcePolicy;
import com.cargoair.sms.rectification.domain.RectificationTaskEntity;
import com.cargoair.sms.rectification.repository.RectificationTaskRepository;
import org.springframework.stereotype.Service;

@Service
public class RectificationReportTaskQueryService implements RectificationReportTaskQueryPort {

    private final RectificationTaskRepository rectificationTaskRepository;

    public RectificationReportTaskQueryService(RectificationTaskRepository rectificationTaskRepository) {
        this.rectificationTaskRepository = rectificationTaskRepository;
    }

    @Override
    public Long findAssigneeIdForReport(String reportNo) {
        return rectificationTaskRepository
                .findBySourceTypeAndSourceNoAndDeletedFlag(RectificationSourcePolicy.SOURCE_REPORT, reportNo, 0)
                .map(RectificationTaskEntity::getAssigneeId)
                .orElse(null);
    }
}
