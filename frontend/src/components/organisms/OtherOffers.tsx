import type { Offer } from "../../types/api";
import OfferCard from "../molecules/OfferCard";

interface OtherOffersInterface {
  offers: Offer[];
}

const OtherOffers = (props: OtherOffersInterface) => {
  return (
    <div className="flex flex-col gap-4 items-start w-300 mb-40" id="other-offers">
      <h2 className="text-xl! mb-0!">Recommended offers</h2>
      {props.offers.map((offer) => (
        <OfferCard key={offer.id} offer={offer} />
      ))}
    </div>
  );
};
export default OtherOffers;
