package com.cargoair.sms.support.api;

import com.cargoair.sms.identity.application.AccessControlService;
import com.cargoair.sms.shared.api.ApiResponse;
import com.cargoair.sms.support.domain.DictItemEntity;
import com.cargoair.sms.support.domain.DictTypeEntity;
import com.cargoair.sms.support.repository.DictItemRepository;
import com.cargoair.sms.support.repository.DictTypeRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dictionaries")
public class DictionaryController {

    private static final String PERMISSION_DICT_VIEW = "sms:dict:view";
    private static final String PERMISSION_DICT_EDIT = "sms:dict:edit";

    private final DictTypeRepository dictTypeRepository;
    private final DictItemRepository dictItemRepository;
    private final AccessControlService accessControlService;

    public DictionaryController(DictTypeRepository dictTypeRepository,
                                DictItemRepository dictItemRepository,
                                AccessControlService accessControlService) {
        this.dictTypeRepository = dictTypeRepository;
        this.dictItemRepository = dictItemRepository;
        this.accessControlService = accessControlService;
    }

    @GetMapping("/{dictType}")
    public ApiResponse<List<Map<String, String>>> items(@PathVariable String dictType,
                                                        HttpServletRequest request) {
        requireView(request);
        return ApiResponse.success(listItems(dictType));
    }

    @PostMapping("/types")
    public ApiResponse<?> createType(@Valid @RequestBody DictTypeRequest body,
                                     HttpServletRequest request) {
        requireEdit(request);
        if (dictTypeRepository.findByDictTypeCode(body.dictTypeCode()).isPresent()) {
            throw new IllegalArgumentException("字典类型编码已存在");
        }
        DictTypeEntity entity = new DictTypeEntity();
        entity.setDictTypeCode(body.dictTypeCode().trim());
        entity.setDictTypeName(body.dictTypeName().trim());
        entity.setStatus("A");
        dictTypeRepository.save(entity);
        return ApiResponse.success(Map.of("dictTypeCode", entity.getDictTypeCode(), "status", entity.getStatus()));
    }

    @PutMapping("/types/{dictType}")
    public ApiResponse<?> updateType(@PathVariable String dictType,
                                     @Valid @RequestBody DictTypeRequest body,
                                     HttpServletRequest request) {
        requireEdit(request);
        DictTypeEntity entity = dictTypeRepository.findByDictTypeCode(dictType).orElseThrow();
        entity.setDictTypeName(body.dictTypeName().trim());
        dictTypeRepository.save(entity);
        return ApiResponse.success(Map.of("dictTypeCode", entity.getDictTypeCode(), "status", entity.getStatus()));
    }

    @PostMapping("/types/{dictType}/disable")
    public ApiResponse<?> disableType(@PathVariable String dictType,
                                      HttpServletRequest request) {
        requireEdit(request);
        DictTypeEntity entity = dictTypeRepository.findByDictTypeCode(dictType).orElseThrow();
        entity.setStatus("I");
        dictTypeRepository.save(entity);
        return ApiResponse.success(Map.of("dictTypeCode", entity.getDictTypeCode(), "status", entity.getStatus()));
    }

    @PostMapping("/types/{dictType}/enable")
    public ApiResponse<?> enableType(@PathVariable String dictType,
                                     HttpServletRequest request) {
        requireEdit(request);
        DictTypeEntity entity = dictTypeRepository.findByDictTypeCode(dictType).orElseThrow();
        entity.setStatus("A");
        dictTypeRepository.save(entity);
        return ApiResponse.success(Map.of("dictTypeCode", entity.getDictTypeCode(), "status", entity.getStatus()));
    }

    @PostMapping("/{dictType}/items")
    public ApiResponse<?> createItem(@PathVariable String dictType,
                                     @Valid @RequestBody DictItemRequest body,
                                     HttpServletRequest request) {
        requireEdit(request);
        if (dictItemRepository.findByDictTypeCodeAndItemCode(dictType, body.code()).isPresent()) {
            throw new IllegalArgumentException("字典项编码已存在");
        }
        DictItemEntity entity = new DictItemEntity();
        entity.setDictTypeCode(dictType);
        entity.setItemCode(body.code().trim());
        entity.setItemName(body.name().trim());
        entity.setItemValue(body.value() == null ? "" : body.value().trim());
        entity.setSortNo(body.sortNo() == null ? 0 : body.sortNo());
        entity.setStatus("A");
        dictItemRepository.save(entity);
        return ApiResponse.success(Map.of("code", entity.getItemCode(), "status", entity.getStatus()));
    }

    @PutMapping("/{dictType}/items/{itemCode}")
    public ApiResponse<?> updateItem(@PathVariable String dictType,
                                     @PathVariable String itemCode,
                                     @Valid @RequestBody DictItemRequest body,
                                     HttpServletRequest request) {
        requireEdit(request);
        DictItemEntity entity = dictItemRepository.findByDictTypeCodeAndItemCode(dictType, itemCode).orElseThrow();
        entity.setItemName(body.name().trim());
        entity.setItemValue(body.value() == null ? "" : body.value().trim());
        entity.setSortNo(body.sortNo() == null ? entity.getSortNo() : body.sortNo());
        dictItemRepository.save(entity);
        return ApiResponse.success(Map.of("code", entity.getItemCode(), "status", entity.getStatus()));
    }

    @PostMapping("/{dictType}/items/{itemCode}/disable")
    public ApiResponse<?> disableItem(@PathVariable String dictType,
                                      @PathVariable String itemCode,
                                      HttpServletRequest request) {
        requireEdit(request);
        DictItemEntity entity = dictItemRepository.findByDictTypeCodeAndItemCode(dictType, itemCode).orElseThrow();
        entity.setStatus("I");
        dictItemRepository.save(entity);
        return ApiResponse.success(Map.of("code", entity.getItemCode(), "status", entity.getStatus()));
    }

    @PostMapping("/{dictType}/items/{itemCode}/enable")
    public ApiResponse<?> enableItem(@PathVariable String dictType,
                                     @PathVariable String itemCode,
                                     HttpServletRequest request) {
        requireEdit(request);
        DictItemEntity entity = dictItemRepository.findByDictTypeCodeAndItemCode(dictType, itemCode).orElseThrow();
        entity.setStatus("A");
        dictItemRepository.save(entity);
        return ApiResponse.success(Map.of("code", entity.getItemCode(), "status", entity.getStatus()));
    }

    private List<Map<String, String>> listItems(String dictType) {
        return dictItemRepository.findByDictTypeCodeOrderByIdAsc(dictType)
                .stream()
                .map(item -> Map.of(
                        "code", item.getItemCode(),
                        "name", item.getItemName(),
                        "value", item.getItemValue() == null ? "" : item.getItemValue(),
                        "status", item.getStatus() == null ? "A" : item.getStatus()
                ))
                .toList();
    }

    private void requireView(HttpServletRequest request) {
        accessControlService.requireAnyPermission(accessControlService.resolveUsername(request), PERMISSION_DICT_VIEW, PERMISSION_DICT_EDIT);
    }

    private void requireEdit(HttpServletRequest request) {
        accessControlService.requirePermission(accessControlService.resolveUsername(request), PERMISSION_DICT_EDIT);
    }

    public record DictTypeRequest(@NotBlank String dictTypeCode, @NotBlank String dictTypeName) {
    }

    public record DictItemRequest(@NotBlank String code, @NotBlank String name, String value, Integer sortNo) {
    }
}
