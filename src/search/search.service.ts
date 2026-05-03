import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Meilisearch } from 'meilisearch';
import { PrismaService } from '../prisma/prisma.service';
import { LawyerSearchDto } from '../lawyers/dto/lawyer.dto';

@Injectable()
export class SearchService implements OnModuleInit {
  private client: Meilisearch;
  private readonly INDEX = 'lawyers';

  constructor(
    private config: ConfigService,
    private prisma: PrismaService,
  ) {
    this.client = new Meilisearch({
      host: this.config.get<string>('MEILISEARCH_HOST', 'http://localhost:7700'),
      apiKey: this.config.get<string>('MEILISEARCH_API_KEY', ''),
    });
  }

  async onModuleInit() {
    await this.client.createIndex(this.INDEX, { primaryKey: 'id' });
    const index = this.client.index(this.INDEX);
    await index.updateFilterableAttributes(['cities', 'specializations', 'experienceYears', 'avgRating', 'consultationFee', 'verificationStatus']);
    await index.updateSortableAttributes(['avgRating', 'experienceYears', 'consultationFee']);
    await index.updateSearchableAttributes(['fullName', 'bio', 'cities', 'specializations']);
  }

  async syncLawyer(lawyerId: number) {
    const lawyer = await this.prisma.lawyerProfile.findUnique({
      where: { id: lawyerId },
      include: { specializations: { include: { specialization: true } } },
    });
    if (!lawyer) return;

    const doc = {
      id: lawyer.id,
      fullName: lawyer.fullName,
      bio: lawyer.bio ?? '',
      cities: lawyer.cities as string[],
      specializations: lawyer.specializations.map((s) => s.specialization.name),
      experienceYears: lawyer.experienceYears,
      consultationFee: Number(lawyer.consultationFee),
      avgRating: lawyer.avgRating,
      totalReviews: lawyer.totalReviews,
      photoUrl: lawyer.photoUrl ?? '',
      verificationStatus: lawyer.verificationStatus,
    };

    await this.client.index(this.INDEX).addDocuments([doc]);
  }

  async removeLawyer(lawyerId: number) {
    await this.client.index(this.INDEX).deleteDocument(lawyerId);
  }

  async search(dto: LawyerSearchDto) {
    const filters: string[] = ['verificationStatus = "APPROVED"'];

    if (dto.city) filters.push(`cities = "${dto.city}"`);
    if (dto.specialization) filters.push(`specializations = "${dto.specialization}"`);
    if (dto.minExperience !== undefined) filters.push(`experienceYears >= ${dto.minExperience}`);
    if (dto.maxFee !== undefined) filters.push(`consultationFee <= ${dto.maxFee}`);
    if (dto.minRating !== undefined) filters.push(`avgRating >= ${dto.minRating}`);

    const page = dto.page ?? 1;
    const limit = dto.limit ?? 10;

    const result = await this.client.index(this.INDEX).search(dto.q ?? '', {
      filter: filters.join(' AND '),
      sort: ['avgRating:desc'],
      limit,
      offset: (page - 1) * limit,
    });

    return {
      hits: result.hits,
      total: result.estimatedTotalHits,
      page,
      limit,
    };
  }
}
