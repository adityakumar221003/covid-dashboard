
const Tile = ({ icon, title, value, change }) => {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-xl" aria-hidden="true">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-gray-900 sm:text-xl">
        {value}
      </p>
      {change && <p className="mt-2 text-xs font-medium text-gray-500">{change}</p>}
    </div>
  );
};

export default Tile;