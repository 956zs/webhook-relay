import { TemplateScreen } from '@/components/template-screen';

export default async function TemplatePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <TemplateScreen id={id} />;
}
