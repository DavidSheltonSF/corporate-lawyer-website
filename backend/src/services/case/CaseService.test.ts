import { describe, expect, it } from 'vitest';
import { CaseService } from './CaseService.js';
import { createMockCaseRepository } from '../../tests/mocks/repositories/createMockCaseRepository.js';
import { CaseMocker } from '../../tests/mocks/entities/CaseMoker.js';
import { createMockEventBus } from '../../tests/mocks/repositories/createMockEventBus.js';
import { ValidationError } from '../../errors/presentation/ValidationError.js';
import { UpdateCaseDTO } from '../../dtos/case/UpdateCaseDTO.js';
import { CaseFieldsMocker } from '../../tests/mocks/fields/CaseFieldsMocker.js';
import { createMockPage } from '../../tests/mocks/createMockPage.js';
import { PageParams } from '../../types/PageParams.js';
import { DuplicatedCaseNumberError } from '../../errors/domain/DuplicatedCaseNumberError.js';
import { CasesStatus } from '../../types/CasesStatus.js';
import { BrazilState } from '../../types/BrazilState.js';
import { City } from '../../types/City.js';

describe(`Test ${CaseService.name}`, () => {
  function makeSut() {
    const caseRepository = createMockCaseRepository();
    const eventBus = createMockEventBus();
    const caseService = new CaseService(caseRepository, eventBus);
    const fakeId = 'fakeId';

    return {
      caseRepository,
      caseService,
      fakeId,
    };
  }

  describe('create', () => {
    it('should create a new case', async () => {
      const { caseRepository, caseService } = makeSut();
      const caseData = CaseMocker.mockCreateCaseDTO();

      const expectedCase = CaseMocker.mockCaseDTOWithId();
      caseRepository.create.mockResolvedValue(expectedCase);

      const createdCase = await caseService.create(caseData);

      expect(createdCase).toMatchObject(expectedCase);
      expect(caseRepository.create).toHaveBeenCalledWith(caseData);
    });

    it('should throw ValidationError if any provided field is invalid', async () => {
      const { caseRepository, caseService } = makeSut();
      const caseData = CaseMocker.mockCreateCaseDTO();
      caseData.caseNumber = 'invalid case number';

      await expect(caseService.create(caseData)).rejects.toThrow(ValidationError);
      expect(caseRepository.create).not.toHaveBeenCalled();
    });

    it('should throw DuplicatedCaseNumberError if the a case with the case number provided already exists', async () => {
      const { caseRepository, caseService } = makeSut();
      const caseData = CaseMocker.mockCreateCaseDTO();

      caseRepository.existsByCaseNumber.mockResolvedValue(true);

      await expect(caseService.create(caseData)).rejects.toThrow(DuplicatedCaseNumberError);
      expect(caseRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('updateById', () => {
    it('should update a case', async () => {
      const { caseRepository, caseService, fakeId } = makeSut();

      const updateData: UpdateCaseDTO = {
        title: CaseFieldsMocker.mockCaseTitle(),
        caseNumber: CaseFieldsMocker.mockCaseNumber(),
        description: CaseFieldsMocker.mockDescription(),
        court: 'STJ',
        courtDivision: 'TESTE',
        status: CasesStatus.open,
        location: {
          state: BrazilState.RIO_DE_JANEIRO,
          city: City.BELFORD_ROXO,
        },
      };

      const expectedCase = CaseMocker.mockCaseDTOWithId();
      caseRepository.findById.mockResolvedValue(expectedCase);
      caseRepository.updateById.mockResolvedValue(expectedCase);

      const updatedCase = await caseService.updateById(fakeId, updateData);

      expect(updatedCase).toMatchObject(expectedCase);
      expect(caseRepository.updateById).toHaveBeenCalledWith(fakeId, updateData);
    });

    it('should throw ValidationError if any field is invalid', async () => {
      const { caseRepository, caseService, fakeId } = makeSut();

      const updateData: UpdateCaseDTO = {
        title: '8$ss@',
        caseNumber: CaseFieldsMocker.mockCaseNumber(),
        description: CaseFieldsMocker.mockDescription(),
        court: 'STJ',
        courtDivision: 'TESTE',
        status: CasesStatus.open,
        location: {
          state: BrazilState.RIO_DE_JANEIRO,
          city: City.BELFORD_ROXO,
        },
      };

      await expect(caseService.updateById(fakeId, updateData)).rejects.toThrow(ValidationError);
      expect(caseRepository.updateById).not.toHaveBeenCalled();
    });

    it('should throw DuplicatedCaseNumberError a case with the case number provided already exists', async () => {
      const { caseRepository, caseService, fakeId } = makeSut();

      const updateData: UpdateCaseDTO = {
        title: CaseFieldsMocker.mockCaseTitle(),
        caseNumber: CaseFieldsMocker.mockCaseNumber(),
        description: CaseFieldsMocker.mockDescription(),
        court: 'STJ',
        courtDivision: 'TESTE',
        status: CasesStatus.open,
        location: {
          state: BrazilState.RIO_DE_JANEIRO,
          city: City.BELFORD_ROXO,
        },
      };
      const expectedCase = CaseMocker.mockCaseDTOWithId()
      caseRepository.findById.mockResolvedValue(expectedCase);

      await expect(caseService.updateById(fakeId, updateData)).rejects.toThrow(
        DuplicatedCaseNumberError
      );
      expect(caseRepository.updateById).not.toHaveBeenCalled();
    });

    it('should return null the case is not found', async () => {
      const { caseRepository, caseService, fakeId } = makeSut();

      const updateData: UpdateCaseDTO = {
        title: CaseFieldsMocker.mockCaseTitle(),
        caseNumber: CaseFieldsMocker.mockCaseNumber(),
        description: CaseFieldsMocker.mockDescription(),
        court: 'STJ',
        courtDivision: 'TESTE',
        status: CasesStatus.open,
        location: {
          state: BrazilState.RIO_DE_JANEIRO,
          city: City.BELFORD_ROXO,
        },
      };

      caseRepository.findById.mockResolvedValue(null);

      const updatedCase = await caseService.updateById(fakeId, updateData);

      expect(updatedCase).toBeNull();
      expect(caseRepository.updateById).toHaveBeenCalledWith(fakeId, updateData);
    });
  });

  describe('findAll', () => {
    it('should find all cases with the provided page params', async () => {
      const { caseRepository, caseService } = makeSut();

      const limit = 4;
      const page = 1;

      const mockPage = createMockPage([], { limit, page });
      caseRepository.findAll.mockResolvedValue(mockPage);

      const pageParams: PageParams = {
        limit,
        page,
      };
      const cases = await caseService.findAll(pageParams);

      expect(cases).toMatchObject(mockPage);
      expect(caseRepository.findAll).toHaveBeenCalledWith(pageParams);
    });
  });

  describe('findById', () => {
    it('should find a cases by id', async () => {
      const { caseRepository, caseService, fakeId } = makeSut();

      const expectedCase = CaseMocker.mockCaseDTOWithId();
      caseRepository.findById.mockResolvedValue(expectedCase);

      const cas = await caseService.findById(fakeId);

      expect(cas).toMatchObject(expectedCase);
      expect(caseRepository.findById).toHaveBeenCalledWith(fakeId);
    });

    it('should find a populated case by id', async () => {
      const { caseRepository, caseService, fakeId } = makeSut();

      const expectedCase = CaseMocker.mockCaseDTOWithId();
      caseRepository.findPopulatedById.mockResolvedValue(expectedCase);

      const cas = await caseService.findById(fakeId, true);

      expect(cas).toMatchObject(expectedCase);
      expect(caseRepository.findPopulatedById).toHaveBeenCalledWith(fakeId);
    });

    it('should return null if case is not found', async () => {
      const { caseRepository, caseService, fakeId } = makeSut();

      caseRepository.findById.mockResolvedValue(null);

      const cas = await caseService.findById(fakeId);

      expect(cas).toBeNull();
      expect(caseRepository.findById).toHaveBeenCalledWith(fakeId);
    });
  });

  describe('getStatsByClientId', () => {
    it('should return the case statistics by client id', async () => {
      const { caseRepository, caseService, fakeId } = makeSut();

      const expectedStats = { closed: 0, open: 0 };

      caseRepository.getStatsByClientId.mockResolvedValue(expectedStats);

      const stats = await caseService.getStatsByClientId(fakeId);

      expect(stats).toMatchObject(expectedStats);
      expect(caseRepository.getStatsByClientId).toHaveBeenCalledWith(fakeId);
    });
  });

  describe('getStats', () => {
    it('should return the global case statistics', async () => {
      const { caseRepository, caseService } = makeSut();

      const expectedStats = { closed: 0, open: 0 };

      caseRepository.getStats.mockResolvedValue(expectedStats);

      const stats = await caseService.getStats();

      expect(stats).toMatchObject(expectedStats);
      expect(caseRepository.getStats).toHaveBeenCalled();
    });
  });

  describe('deleteById', () => {
    it('should delete a case by id', async () => {
      const { caseRepository, caseService, fakeId } = makeSut();

      const expectedCase = CaseMocker.mockCaseDTOWithId();

      caseRepository.deleteById.mockResolvedValue(expectedCase);

      const deletedCase = await caseService.deleteById(fakeId);

      expect(deletedCase).toMatchObject(expectedCase);
      expect(caseRepository.deleteById).toHaveBeenCalledWith(fakeId);
    });

    it('should return null if case is not found', async () => {
      const { caseRepository, caseService, fakeId } = makeSut();

      caseRepository.deleteById.mockResolvedValue(null);

      const deletedCase = await caseService.deleteById(fakeId);

      expect(deletedCase).toBeNull();
      expect(caseRepository.deleteById).toHaveBeenCalledWith(fakeId);
    });
  });
});
