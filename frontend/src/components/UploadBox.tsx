interface Props {
    onSelect: (file: File) => void;
}

export default function UploadBox({ onSelect }: Props) {
    return (
        <label className="p-6 border-2 border-dashed dark:border-gray-500 rounded-xl cursor-pointer bg-white dark:bg-gray-800">
            <p className="text-center dark:text-white">Click to upload image</p>
            <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files && onSelect(e.target.files[0])}
            />
        </label>
    );
}
