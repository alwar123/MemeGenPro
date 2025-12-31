export default function Categories({ onSelect }) {
  const categories = [
    "dankmemes",
    "anime",
    "tamilmemes",
    "codingmemes",
    "wholesomememes",
    "football"
  ];

  return (
    <div className="categories">
      {categories.map(cat => (
        <button key={cat} onClick={() => onSelect(cat)} className="cat-btn">
          {cat}
        </button>
      ))}
    </div>
  );
}
