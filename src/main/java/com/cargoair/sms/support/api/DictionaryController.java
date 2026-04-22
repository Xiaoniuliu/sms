package com.cargoair.sms.support.api;

import com.cargoair.sms.shared.api.ApiResponse;
import com.cargoair.sms.support.domain.DictItemEntity;
import com.cargoair.sms.support.domain.DictTypeEntity;
import com.cargoair.sms.support.repository.DictItemRepository;
import com.cargoair.sms.support.repository.DictTypeRepository;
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

    private final DictTypeRepository dictTypeRepository;
    private final DictItemRepository dictItemRepository;

    public DictionaryController(DictTypeRepository dictTypeRepository,
                                DictItemRepository dictItemRepository) {
        this.dictTypeRepository = dictTypeRepository;
        this.dictItemRepository = dictItemRepository;
    }

    @GetMapping("/{dictType}")
    public ApiResponse<List<Map<String, String>>> items(@PathVariable String dictType) {
        return ApiResponse.success(listItems(dictType));
    }

    @PostMapping("/types")
    public ApiResponse<?> createType(@Valid @RequestBody DictTypeRequest request) {
        if (dictTypeRepository.findByDictTypeCode(request.dictTypeCode()).isPresent()) {
            throw new IllegalArgumentException("字典类型编码已存在");
        }
        DictTypeEntity entity = new DictTypeEntity();
        entity.setDictTypeCode(request.dictTypeCode().trim());
        entity.setDictTypeName(request.dictTypeName().trim());
        entity.setStatus("A");
        dictTypeRepository.save(entity);
        return ApiResponse.success(Map.of("dictTypeCode", entity.getDictTypeCode(), "status", entity.getStatus()));
    }

    @PutMapping("/types/{dictType}")
    public ApiResponse<?> updateType(@PathVariable String dictType,
                                     @Valid @RequestBody DictTypeRequest request) {
        DictTypeEntity entity = dictTypeRepository.findByDictTypeCode(dictType).orElseThrow();
        entity.setDictTypeName(request.dictTypeName().trim());
        dictTypeRepository.save(entity);
        return ApiResponse.success(Map.of("dictTypeCode", entity.getDictTypeCode(), "status", entity.getStatus()));
    }

    @PostMapping("/types/{dictType}/disable")
    public ApiResponse<?> disableType(@PathVariable String dictType) {
        DictTypeEntity entity = dictTypeRepository.findByDictTypeCode(dictType).orElseThrow();
        entity.setStatus("I");
        dictTypeRepository.save(entity);
        return ApiResponse.success(Map.of("dictTypeCode", entity.getDictTypeCode(), "status", entity.getStatus()));
    }

    @PostMapping("/types/{dictType}/enable")
    public ApiResponse<?> enableType(@PathVariable String dictType) {
        DictTypeEntity entity = dictTypeRepository.findByDictTypeCode(dictType).orElseThrow();
        entity.setStatus("A");
        dictTypeRepository.save(entity);
        return ApiResponse.success(Map.of("dictTypeCode", entity.getDictTypeCode(), "status", entity.getStatus()));
    }

    @PostMapping("/{dictType}/items")
    public ApiResponse<?> createItem(@PathVariable String dictType,
                                     @Valid @RequestBody DictItemRequest request) {
        if (dictItemRepository.findByDictTypeCodeAndItemCode(dictType, request.code()).isPresent()) {
            throw new IllegalArgumentException("字典项编码已存在");
        }
        DictItemEntity entity = new DictItemEntity();
        entity.setDictTypeCode(dictType);
        entity.setItemCode(request.code().trim());
        entity.setItemName(request.name().trim());
        entity.setItemValue(request.value() == null ? "" : request.value().trim());
        entity.setSortNo(request.sortNo() == null ? 0 : request.sortNo());
        entity.setStatus("A");
        dictItemRepository.save(entity);
        return ApiResponse.success(Map.of("code", entity.getItemCode(), "status", entity.getStatus()));
    }

    @PutMapping("/{dictType}/items/{itemCode}")
    public ApiResponse<?> updateItem(@PathVariable String dictType,
                                     @PathVariable String itemCode,
                                     @Valid @RequestBody DictItemRequest request) {
        DictItemEntity entity = dictItemRepository.findByDictTypeCodeAndItemCode(dictType, itemCode).orElseThrow();
        entity.setItemName(request.name().trim());
        entity.setItemValue(request.value() == null ? "" : request.value().trim());
        entity.setSortNo(request.sortNo() == null ? entity.getSortNo() : request.sortNo());
        dictItemRepository.save(entity);
        return ApiResponse.success(Map.of("code", entity.getItemCode(), "status", entity.getStatus()));
    }

    @PostMapping("/{dictType}/items/{itemCode}/disable")
    public ApiResponse<?> disableItem(@PathVariable String dictType,
                                      @PathVariable String itemCode) {
        DictItemEntity entity = dictItemRepository.findByDictTypeCodeAndItemCode(dictType, itemCode).orElseThrow();
        entity.setStatus("I");
        dictItemRepository.save(entity);
        return ApiResponse.success(Map.of("code", entity.getItemCode(), "status", entity.getStatus()));
    }

    @PostMapping("/{dictType}/items/{itemCode}/enable")
    public ApiResponse<?> enableItem(@PathVariable String dictType,
                                     @PathVariable String itemCode) {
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

    public record DictTypeRequest(@NotBlank String dictTypeCode, @NotBlank String dictTypeName) {
    }

    public record DictItemRequest(@NotBlank String code, @NotBlank String name, String value, Integer sortNo) {
    }
}
