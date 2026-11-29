import { useContext } from "react";
import Left from "./Left/Left";
import Right from "./Right/Right";
import { NewsContext } from "../../conext";
import NoData from "./NoData";
import { BeatLoader } from "react-spinners";

export default function Main() {
  const { noData, error, loading, retry } = useContext(NewsContext);

  if (loading) {
    return (
      <div className="my-40 text-center">
        <BeatLoader color="#ef4444" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto my-40 px-4 text-center">
        <p className="text-[#ef4444] font-extrabold text-2xl md:text-4xl">
          Error: {error.message}
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-8 rounded-md bg-[#ef4444] px-6 py-2.5 text-base font-semibold text-white transition-colors hover:bg-[#dc2626]"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      {noData ? (
        <NoData />
      ) : (
        <>
          <main className="my-10 lg:my-14">
            <div className="container mx-auto grid grid-cols-12 gap-8">
              <Left />
              <Right />
            </div>
          </main>
        </>
      )}
    </>
  );
}
