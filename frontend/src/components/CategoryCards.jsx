import { Link } from "react-router-dom";

const categories = [
  {
    name: "Kurta Sets",
    img: "https://i.pinimg.com/736x/54/46/58/544658b8ab93d5419d6449f76117962f.jpg",
  },
  {
    name: "Suit Sets",
    img: "https://images.unsplash.com/photo-1617137968427-85924c800a22",
  },
  {
    name: "Tshirt",
    img: "https://images.unsplash.com/photo-1618354691373-d851c5c3a990",
    path: "/tshirts",
  },
  {
    name: "Dresses",
    img: "https://images.unsplash.com/photo-1585487000160-6ebcfceb0d03",
  },
  {
    name: "Tops",
    img: "https://idaho-o.com/cdn/shop/files/IMG_9886_dece5723-640c-4381-a884-4ba61a0b53e3.jpg?v=1744623460",
  },
  {
    name: "Sarees",
    img: "https://images.unsplash.com/photo-1610030469983-98e550d6193c",
  },
  {
    name: "Lehengas",
    img: "https://idaho-o.com/cdn/shop/files/IMG_5990_2a4de460-9a1d-4b82-a639-2be335a68b60.jpg?v=1769765989&width=990",
  },
];

const CategoryCards = () => {
  return (
    <div className="min-h-21 overflow-x-auto bg-brand py-4 sm:py-6">
      <div className="mx-auto flex w-max min-w-full justify-start gap-4 px-4 sm:justify-center sm:gap-6 sm:px-6">
        {categories.map((c) => (
          <Link
            key={c.name}
            to={c.path ?? `/shop?category=${encodeURIComponent(c.name)}`}
            className="group flex shrink-0 cursor-pointer flex-col items-center"
          >
            {/* Circle image */}
            <div className="h-20 w-20 overflow-hidden rounded-full sm:h-24 sm:w-24 md:h-32 md:w-32">
              <img
                src={c.img}
                alt=""
                className="w-full h-full object-cover transition-transform duration-600 group-hover:scale-110"
              />
            </div>

            {/* Name */}
            <p className="mt-2 text-sm font-medium text-white">{c.name}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default CategoryCards;
