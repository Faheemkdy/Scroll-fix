export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/80 backdrop-blur-md">
      <div className="relative flex items-center justify-center">
        {/* Outer Ring */}
        <div className="w-16 h-16 border-[3px] border-gray-100 rounded-full"></div>
        {/* Spinning Ring */}
        <div 
          className="absolute inset-0 w-16 h-16 border-[3px] border-[#7B2FBE] rounded-full border-t-transparent animate-spin"
        ></div>
        {/* Inner pulsing dot */}
        <div className="absolute w-3 h-3 bg-[#7B2FBE] rounded-full animate-pulse"></div>
      </div>
      <p className="mt-6 text-[10px] font-black uppercase tracking-[0.4em] text-[#7B2FBE] animate-pulse">
        Loading...
      </p>
    </div>
  );
}
