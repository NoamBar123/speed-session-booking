import { useTranslation } from "react-i18next";
import type { StationType } from "@/contexts/CartContext";

export const useStationLabel = () => {
  const { t } = useTranslation();
  return (st: StationType) => t(`stations.${st}`);
};
