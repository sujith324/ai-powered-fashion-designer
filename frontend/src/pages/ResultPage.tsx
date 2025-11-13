import { useEffect, useState } from "react";
import { useLocation, Link } from "react-router-dom";

function useQuery() {
    return new URLSearchParams(useLocation().search);
}

export default function ResultPage() {
    const q = useQuery();
    const img = q.get("img");
    const [url, setUrl] = useState<string | null>(null);

    useEffect(() => {
        if (img) setUrl(decodeURIComponent(img));
    }, [img]);

    return (
        <div className="p-6 max-w-3xl mx-auto dark:text-white">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Your Try-On Result</h1>
                <Link to="/generate" className="text-blue-600 dark:text-blue-300">Generate Another</Link>
            </div>

            {url && (
                <div className="mt-6 bg-white dark:bg-gray-800 p-4 rounded shadow">
                    <img src={url} className="w-full rounded" />
                </div>
            )}
        </div>
    );
}
