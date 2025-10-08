import IndicatorBox from "./ui/indicatorBox";

export default function DoblonIndicator({ amount }: { amount: number }) {
  return (
    <IndicatorBox>
        <div className="flex items-center justify-center">
          <img src="/games/doblon.png" alt="Doblon" className="w-8 h-8 mr-2" />
          <span className="text-white text-xl font-normal font-timonela-normal leading-loose" style={{ WebkitTextStroke: `2px #243877`}}>{amount}</span>
        </div>
    </IndicatorBox>
  );
}