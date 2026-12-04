import { ImagePlus, ArrowRight } from "lucide-react";

export default function CustomOrderCard({ onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative overflow-hidden bg-white rounded-2xl p-6 border-2 border-dashed border-gray-300 hover:border-[#3e9d24] hover:bg-[#3e9d24]/[0.03] transition-all duration-200 flex flex-col items-center justify-center text-center min-h-[300px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3e9d24] focus-visible:ring-offset-2"
    >
      <div className="w-16 h-16 rounded-2xl bg-[#3e9d24]/10 group-hover:bg-[#3e9d24] text-[#3e9d24] group-hover:text-white flex items-center justify-center transition-colors duration-200 mb-4">
        <ImagePlus className="w-8 h-8" strokeWidth={1.75} />
      </div>

      <h4 className="text-lg font-bold text-gray-800 group-hover:text-[#3e9d24] transition-colors">
        Order your own design
      </h4>

      <p className="text-sm text-gray-500 mt-1.5 max-w-[24ch]">
        Got a picture of what you want? Upload it and we'll make it for you.
      </p>

      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-[#3e9d24] group-hover:bg-[#2f7d1b] px-4 py-2 rounded-full transition-colors">
        Start my order
        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </button>
  );
}