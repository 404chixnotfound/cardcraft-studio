export type TemplateId = 'swiss' | 'tech' | 'editorial' | 'gradient' | 'dark' | 'minimal';
export interface BusinessCardDesign {
  title: string;
  templateId: TemplateId;
  fields: {
    name: string; role: string; company: string; phone: string; email: string;
    website: string; logoIcon: string; logoImage: string; photoImage: string;
  };
  style: {
    fontFamily: string; accentColor: string; borderRadiusRem: number;
    paddingRem: number; borderWidthPx: number; marginRem: number;
    boxSizing: 'border-box' | 'content-box';
  };
}
export interface CarouselItem {
  id: TemplateId; name: string; card: BusinessCardDesign;
}
