/* A catalog where visitors can browse every product in the marketplace. They can
narrow the list with filters (for example platform, region or price), change the order, and
search by name. */

import FilterMenu from "../components/organisms/FilterMenu";
import StoreResults from "../components/organisms/StoreResults";

const StorePage = () => {
  return (
    <>
      <div className="flex items-center justify-between gap-2 pt-6">
        <h1 className="text-3xl font-extrabold mt-2.5 mb-7.5">
          Games, Gift Cards, Top-Ups & More | Best Deals
        </h1>
      </div>
      <div
        className="grid gap-5 mb-10"
        style={{ gridTemplateColumns: "220px calc(100% - 240px)" }}
      >
        <FilterMenu />
        <StoreResults />
      </div>
    </>
  );
};

export default StorePage;
