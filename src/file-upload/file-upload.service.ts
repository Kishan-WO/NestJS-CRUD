import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { File as FileEntity } from './entities/file.entity';
import { Repository } from 'typeorm';
import { CloudinaryService } from './cloudinary/cloudinary.service';
import { User } from '@/auth/entities/user.entity';

@Injectable()
export class FileUploadService {
  constructor(
    @InjectRepository(FileEntity)
    private readonly fileRepository: Repository<FileEntity>,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async uploadFile(
    file: Express.Multer.File,
    description: string | undefined,
    user: User,
  ): Promise<FileEntity> {
    const cloudinaryResponse = await this.cloudinaryService.uploadFile(file);

    const newlyCreatedFile = this.fileRepository.create({
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      publicId: cloudinaryResponse?.public_id,
      url: cloudinaryResponse?.secure_url,
      description,
      uploader: user,
    });

    return this.fileRepository.save(newlyCreatedFile);
  }

  async findAll(): Promise<FileEntity[]> {
    return this.fileRepository.find({
      relations: ['uploader'],
      order: { createdAt: 'DESC' },
    });
  }

  async remove(id: string): Promise<void> {
    const fileToBeDeleted = await this.fileRepository.findOne({
      where: { id },
    });

    if (!fileToBeDeleted) {
      throw new NotFoundException(`File with ID ${id} not found!`);
    }

    await this.cloudinaryService.deleteFile(fileToBeDeleted.publicId);

    await this.fileRepository.remove(fileToBeDeleted);
  }
}
