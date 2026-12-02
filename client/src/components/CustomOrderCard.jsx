export default function CustomOrderCard({ onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group bg-white rounded-2xl p-6 border-2 border-dashed border-gray-300 hover:border-[#3e9d24] hover:bg-[#3e9d24]/[0.03] transition-all duration-200 flex flex-col items-center justify-center text-center min-h-[300px] cursor-pointer"
    >
      <div className="w-14 h-14 rounded-full bg-gray-100 group-hover:bg-[#3e9d24] text-gray-700 group-hover:text-white flex items-center justify-center transition-colors duration-200 mb-4">
        <span className="text-3xl leading-none font-light">+</span>
      </div>

      <h4 className="text-base font-bold text-gray-800 group-hover:text-[#3e9d24] transition-colors">
        Custom Design Order
      </h4>

      <p className="text-xs sm:text-sm text-gray-500 mt-1.5 max-w-[22ch]">
        Have your own design? Upload a photo, drop your phone number, and we'll call you.
      </p>

      <span className="mt-4 inline-flex items-center text-xs font-semibold text-[#3e9d24] bg-[#3e9d24]/10 px-3 py-1 rounded-full">
        Request Call & Quote
      </span>
    </button>
  );
}