import { DEFAULT_COLOR, hex } from '@/lib/color';
import { plain, type Message, type Part } from '@/lib/embed';
import { Picture } from '@/components/message';

const has = (parts: Part[]) => plain(parts).trim() !== '';

/** The embed the way Discord's dark theme draws it, in Discord's own colours and sizes. */
export function EmbedPreview({ message, timestamp }: { message: Message; timestamp: boolean }) {
    const text = 'text-[14px] leading-[18px] font-normal';
    return (
        <div className="w-full max-w-[516px] rounded-[4px] border-l-4 bg-[#242429] px-4 pt-2 pb-4 text-[#dfe0e2]" style={{ borderColor: hex(message.color ?? DEFAULT_COLOR), fontFamily: '"gg sans", "Noto Sans TC", "Noto Sans CJK TC", "Helvetica Neue", Arial, sans-serif', fontStretch: '100%' }}>
            <div className="flex gap-4">
                <div className="min-w-0 flex-1 break-words">
                    {has(message.author) && (
                        <p className="mt-2 flex items-center gap-2 text-[14px] leading-[18px] font-semibold text-white">
                            {message.authorIcon && <Picture src={message.authorIcon} className="size-6 rounded-full object-cover" />}
                            {plain(message.author)}
                        </p>
                    )}
                    {has(message.title) && <p className={`mt-2 text-[16px] leading-[20px] font-semibold ${message.url ? 'text-[#7cb7ff]' : 'text-white'}`}>{plain(message.title)}</p>}
                    {has(message.text) && <p className={`mt-2 whitespace-pre-line ${text}`}>{plain(message.text)}</p>}
                    {message.fields.length > 0 && (
                        <dl className={`mt-2 grid grid-cols-3 gap-2 ${text}`}>
                            {message.fields.map((field, index) => (
                                <div key={index} className={field.inline ? '' : 'col-span-3'}>
                                    <dt className="font-semibold text-white">{plain(field.name) || 'Field'}</dt>
                                    <dd className="whitespace-pre-line">{plain(field.value)}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                </div>
                {message.thumbnail && <Picture src={message.thumbnail} className="mt-2 max-h-20 max-w-20 rounded-[4px] object-contain" />}
            </div>
            {message.image && <Picture src={message.image} className="mt-4 max-h-[300px] max-w-full rounded-[4px]" />}
            {(has(message.footer) || timestamp) && (
                <p className="mt-2 flex items-center gap-2 text-[12px] leading-[16px]">
                    {has(message.footer) && message.footerIcon && <Picture src={message.footerIcon} className="size-5 rounded-full object-cover" />}
                    {has(message.footer) && <span>{plain(message.footer)}</span>}
                    {has(message.footer) && timestamp && <span>•</span>}
                    {timestamp && <span suppressHydrationWarning>今天 {new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false })}</span>}
                </p>
            )}
        </div>
    );
}
