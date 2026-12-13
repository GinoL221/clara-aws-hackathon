import type { GuidePlan, Language } from "../types/guide";
import { PAQUETE_RETENIDO } from "./paqueteRetenido";
import { SMS_CUENTA_BLOQUEADA } from "./smsCuentaBloqueada";
import { TURNO_MEDICO_PRUEBA } from "./turnoMedico";

const PRESETS_BY_ID = {
  "sms-cuenta-bloqueada": SMS_CUENTA_BLOQUEADA,
  "aviso-paquete-retenido": PAQUETE_RETENIDO,
  "turno-medico-prueba": TURNO_MEDICO_PRUEBA
} as const;

export type PresetId = keyof typeof PRESETS_BY_ID;

export function getPresets(language: Language): GuidePlan[] {
  return [
    SMS_CUENTA_BLOQUEADA[language],
    PAQUETE_RETENIDO[language],
    TURNO_MEDICO_PRUEBA[language]
  ];
}

export function getPresetById(id: string, language: Language): GuidePlan | null {
  if (id in PRESETS_BY_ID) {
    return PRESETS_BY_ID[id as PresetId][language];
  }
  return null;
}
