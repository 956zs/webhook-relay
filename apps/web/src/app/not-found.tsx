import Link from 'next/link';

export default function NotFound() {
    return (
        <main className="screen">
            <span />
            <h1 className="self-center text-huge leading-[1.12] tracking-[-.035em]">沒有這一頁</h1>
            <div className="actions">
                <Link href="/" className="pill pill-white">最新訊息</Link>
            </div>
        </main>
    );
}
