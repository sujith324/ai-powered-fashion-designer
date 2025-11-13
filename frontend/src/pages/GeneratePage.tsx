import { useState } from "react";
import axios from "axios";
import Loader from "../components/Loader";
import { useNavigate } from "react-router-dom";

export default function GeneratePage() {
    const [preview, setPreview] = useState<string | null>(null);
    const [userImage, setUserImage] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const uploadImage = (file: File) => {
        setUserImage(file);
        setPreview(URL.createObjectURL(file));
    };

    const generateImage = async () => {
        if (!userImage) return alert("Please upload your image");

        const form = new FormData();
        form.append("user_image", userImage);
        form.append("gender", "men");

        try {
            setLoading(true);
            const res = await axios.post("http://127.0.0.1:8000/generate", form, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            const path = res.data.result_image;
            const full = `http://127.0.0.1:8000/${path}`;

            navigate(`/result?img=${encodeURIComponent(full)}`);
        } catch (err) {
            alert("Try-on failed!");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 dark:text-white">
            <h1 className="text-3xl font-bold mb-4">Generate Try-On</h1>

            <input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files && uploadImage(e.target.files[0])}
            />

            {preview && <img src={preview} className="w-48 mt-4 rounded" />}

            <button className="bg-blue-600 text-white p-2 mt-4 rounded" onClick={generateImage}>
                {loading ? "Generating..." : "Generate"}
            </button>

            {loading && <Loader />}
        </div>
    );
}
