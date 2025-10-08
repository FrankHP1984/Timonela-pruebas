import IndicatorBox from "./ui/indicatorBox";

export default function DoblonAndPositionIndicator({ amount,positionRanking }: { amount: number, positionRanking: number }) {
  return (
    <IndicatorBox>
        <div className="flex items-center justify-center">
          <span className="text-white font-bold text-xl">🏆 {positionRanking}</span>
          <img src="/games/doblon.png" alt="Doblon" className="w-8 h-8 m-2" />
          <span className="text-white font-bold text-xl">{amount}</span>
        </div>
    </IndicatorBox>
  );
}