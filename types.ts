export type CardStyle = 'traditional' | 'modern' | 'minimal';

export interface WeddingFormData {
  groomName: string;
  brideName: string;
  weddingDate: string;
  weddingTime: string;
  venue: string;
  brideParents: string;
  groomParents: string;
  userEmail: string;
}

export interface GeneratedDesign {
  designName: string;
  downloadUrl: string;
  variationIndex: number;
  style: CardStyle;
}

export interface WebhookResponse {
  success: boolean;
  message: string;
  data: {
    brideName: string;
    groomName: string;
    totalDesigns: number;
    designs: GeneratedDesign[];
  };
}

export interface ValidationErrors {
  [key: string]: string;
}
