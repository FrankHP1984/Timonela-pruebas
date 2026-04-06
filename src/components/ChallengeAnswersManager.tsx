import React, { useState, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

import { gameContentService } from "@/services/game-content.service";
import { type ChallengeAnswer } from "@/types/game-content";

const CREW_PSEUDONYMS = [
  "Capitán",
  "Contramaestre",
  "Timonel",
  "Vigía",
  "Cartógrafo",
  "Maquinista",
  "Guardiamarina",
  "Grumete"
];

interface ChallengeAnswersManagerProps {
  challengeId: string;
  onVerified: (value: number) => void;
}

export const ChallengeAnswersManager: React.FC<
  ChallengeAnswersManagerProps
> = ({ challengeId, onVerified }) => {
  const [answers, setAnswers] = useState<ChallengeAnswer[]>([]);
  const [loading, setLoading] = useState(false);
  const [shuffledPseudonyms, setShuffledPseudonyms] = useState<string[]>([]);

  const loadAnswers = async () => {
    setLoading(true);
    try {
      const result = await gameContentService.getChallengeAnswers(challengeId);
      if (result.error) {
        toast.error(result.error);
      } else {
        setAnswers(result.data || []);
      }
    } catch (error) {
      console.error(error);
      toast.error("Error al cargar las preguntas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnswers();
    // Aleatorizar pseudónimos al cargar
    if (shuffledPseudonyms.length === 0) {
      const shuffled = [...CREW_PSEUDONYMS].sort(() => Math.random() - 0.5);
      setShuffledPseudonyms(shuffled);
    }
  }, [challengeId]);

  useEffect(() => {
    onVerified(answers.filter((ans) => ans.verified).length);
  }, [answers]);

  const handleUnverify = async (answerId: string) => {
    if (!confirm("¿Estás seguro de que quieres omitir esta respuesta?")) {
      return;
    }

    try {
      const result = await gameContentService.unverifyAnswer(answerId);
      if (result.error) {
        toast.error("Error al ocultar la respuesta");
      } else {
        toast.success("Respuesta verificada correctamente");
        loadAnswers();
      }
    } catch (error) {
      console.error(error);
      toast.error("Error al eliminar la pregunta");
    }
  };

  const handleVerify = async (answerId: string) => {
    if (!confirm("¿Estás seguro de que quieres verificar esta respuesta?")) {
      return;
    }

    try {
      const verified = answers.filter((ans) => ans.verified).length;

      if (verified >= 10) {
        toast.error("Solo pueden verificarse hasta 10 respuestas");
      } else {
        const result = await gameContentService.verifyAnswer(answerId);
        if (result.error) {
          toast.error("Error al verificar la respuesta");
        } else {
          toast.success("Respuesta verificada correctamente");
          loadAnswers();
        }
      }
    } catch (error) {
      console.error(error);
      toast.error("Error al eliminar la pregunta");
    }
  };

  return (
    <div className="space-y-4">
      {/* Tabla de preguntas */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Respuesta</TableHead>
              <TableHead>Alumno</TableHead>
              <TableHead>Verificado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">
                  Cargando respuestas...
                </TableCell>
              </TableRow>
            ) : (
              answers.map((answer, index) => {
                const pseudonym = shuffledPseudonyms.length > 0 
                  ? shuffledPseudonyms[index % shuffledPseudonyms.length]
                  : CREW_PSEUDONYMS[index % CREW_PSEUDONYMS.length];
                return (
                  <TableRow key={answer.id}>
                    <TableCell className="font-medium max-w-xs">
                      <div className="truncate" title={answer.answer}>
                        {answer.answer}
                      </div>
                    </TableCell>
                    <TableCell>{pseudonym}</TableCell>
                    <TableCell>
                      {answer.verified ? (
                        <Badge>SI</Badge>
                      ) : (
                        <Badge variant="destructive">NO</Badge>
                      )}
                    </TableCell>

                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {!answer.verified && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleVerify(answer.id)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      {answer.verified && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleUnverify(answer.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <EyeOff className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
