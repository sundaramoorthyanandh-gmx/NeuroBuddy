import axios from 'axios';
import FormData from 'form-data';
import { env } from '../config/env';
import { ParsedDocument } from '@neurobuddy/shared-types';

export const pythonBridgeService = {
  /** Send a file buffer to the Python parser and receive Markdown + metadata */
  async parseFile(params: {
    fileBuffer: Buffer;
    fileName: string;
    mimeType: string;
  }): Promise<ParsedDocument> {
    const formData = new FormData();
    formData.append('file', params.fileBuffer, {
      filename: params.fileName,
      contentType: params.mimeType,
    });

    const response = await axios.post<ParsedDocument>(
      `${env.PYTHON_PARSER_URL}/parse`,
      formData,
      {
        headers: formData.getHeaders(),
        timeout: 120_000, // 2 min — large PDFs via Docling can be slow
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      }
    );

    return response.data;
  },

  /** Liveness check before each ingestion job */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await axios.get(`${env.PYTHON_PARSER_URL}/health`, {
        timeout: 5_000,
      });
      return response.data?.status === 'ok';
    } catch {
      return false;
    }
  },
};
