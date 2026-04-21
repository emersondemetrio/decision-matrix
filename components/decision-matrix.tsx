"use client";

import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";

type CriterionDef = {
  id: string;
  name: string;
  weight: number;
  polarity: "positive" | "negative";
};

type OptionScore = {
  criterionId: string;
  score: number;
};

type Option = {
  id: string;
  name: string;
  scores: OptionScore[];
};

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function calcWeightedScore(criteria: CriterionDef[], scores: OptionScore[]): number {
  const totalWeight = criteria.reduce((s, c) => s + c.weight, 0);
  if (totalWeight === 0) return 0;
  const weighted = criteria.reduce((s, c) => {
    const raw = scores.find((sc) => sc.criterionId === c.id)?.score ?? 5;
    const effective = c.polarity === "negative" ? 11 - raw : raw;
    return s + effective * c.weight;
  }, 0);
  return (weighted / totalWeight / 10) * 100;
}

function getVerdict(score: number): { label: string; emoji: string } {
  if (score >= 80) return { label: "Excelente escolha", emoji: "🌟" };
  if (score >= 65) return { label: "Boa opção", emoji: "✅" };
  if (score >= 50) return { label: "Aceitável", emoji: "🤔" };
  if (score >= 35) return { label: "Arriscado", emoji: "⚠️" };
  return { label: "Não recomendado", emoji: "❌" };
}

export function DecisionMatrix() {
  const [criteria, setCriteria] = useState<CriterionDef[]>([]);
  const [options, setOptions] = useState<Option[]>([]);
  const [newCriterionName, setNewCriterionName] = useState("");
  const [newOptionName, setNewOptionName] = useState("");

  const addCriterion = useCallback(() => {
    const name = newCriterionName.trim();
    if (!name) return;
    const newCriterion: CriterionDef = { id: uid(), name, weight: 5, polarity: "positive" };
    setCriteria((prev) => [...prev, newCriterion]);
    setOptions((prev) =>
      prev.map((o) => ({
        ...o,
        scores: [...o.scores, { criterionId: newCriterion.id, score: 5 }],
      }))
    );
    setNewCriterionName("");
  }, [newCriterionName]);

  const removeCriterion = useCallback((id: string) => {
    setCriteria((prev) => prev.filter((c) => c.id !== id));
    setOptions((prev) =>
      prev.map((o) => ({ ...o, scores: o.scores.filter((s) => s.criterionId !== id) }))
    );
  }, []);

  const updateWeight = useCallback((id: string, weight: number) => {
    setCriteria((prev) => prev.map((c) => (c.id === id ? { ...c, weight } : c)));
  }, []);

  const togglePolarity = useCallback((id: string) => {
    setCriteria((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, polarity: c.polarity === "positive" ? "negative" : "positive" } : c
      )
    );
  }, []);

  const addOption = useCallback(() => {
    const name = newOptionName.trim();
    if (!name) return;
    setOptions((prev) => [
      ...prev,
      { id: uid(), name, scores: criteria.map((c) => ({ criterionId: c.id, score: 5 })) },
    ]);
    setNewOptionName("");
  }, [newOptionName, criteria]);

  const removeOption = useCallback((id: string) => {
    setOptions((prev) => prev.filter((o) => o.id !== id));
  }, []);

  const updateScore = useCallback((optionId: string, criterionId: string, score: number) => {
    setOptions((prev) =>
      prev.map((o) =>
        o.id === optionId
          ? { ...o, scores: o.scores.map((s) => (s.criterionId === criterionId ? { ...s, score } : s)) }
          : o
      )
    );
  }, []);

  const scored = options.map((o) => ({
    ...o,
    total: calcWeightedScore(criteria, o.scores),
  }));
  const maxScore = Math.max(...scored.map((s) => s.total), 0);
  const winnerId = scored.length > 1 ? scored.find((s) => s.total === maxScore)?.id : undefined;

  const isEmpty = criteria.length === 0 && options.length === 0;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Matriz de Decisão</h1>
        <p className="text-muted-foreground text-sm">
          Avalie suas opções com base em critérios ponderados para decidir melhor
        </p>
      </div>

      {isEmpty && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-muted-foreground space-y-1">
            <p className="text-base font-medium">Comece adicionando suas opções</p>
            <p className="text-sm">Em seguida, configure os critérios de avaliação</p>
          </CardContent>
        </Card>
      )}

      {/* Options */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Opções</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Nome da opção (ex: Proposta A, Fornecedor X...)"
              value={newOptionName}
              onChange={(e) => setNewOptionName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addOption()}
              className="flex-1"
            />
            <Button onClick={addOption} disabled={!newOptionName.trim()}>
              Adicionar Opção
            </Button>
          </div>
          {options.length > 0 && (
            <>
              <Separator />
              <div className="grid gap-4 md:grid-cols-2">
                {scored.map((option) => {
                  const verdict = getVerdict(option.total);
                  const isWinner = option.id === winnerId;
                  return (
                    <Card key={option.id} className={isWinner ? "ring-2 ring-emerald-500" : ""}>
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between gap-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            {isWinner && <span title="Melhor opção">🏆</span>}
                            {option.name}
                          </CardTitle>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">
                              {verdict.emoji} {verdict.label}
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive h-6 text-xs"
                              onClick={() => removeOption(option.id)}
                            >
                              ×
                            </Button>
                          </div>
                        </div>
                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Pontuação ponderada</span>
                            <span className="font-bold text-foreground text-sm">
                              {option.total.toFixed(1)}%
                            </span>
                          </div>
                          <Progress value={option.total} className="h-2" />
                        </div>
                      </CardHeader>
                      {criteria.length > 0 && (
                        <CardContent className="space-y-3">
                          {criteria.map((c) => {
                            const entry = option.scores.find((s) => s.criterionId === c.id);
                            const score = entry?.score ?? 5;
                            return (
                              <div key={c.id} className="space-y-1">
                                <div className="flex justify-between items-center">
                                  <Label className="text-xs flex items-center gap-1">
                                    {c.name}
                                    <span className={`text-[10px] font-semibold ${c.polarity === "positive" ? "text-emerald-500" : "text-red-500"}`}>
                                      {c.polarity === "positive" ? "↑ melhor" : "↑ pior"}
                                    </span>
                                  </Label>
                                  <span className="text-xs text-muted-foreground">{score}/10</span>
                                </div>
                                <Slider
                                  min={1}
                                  max={10}
                                  step={1}
                                  value={[score]}
                                  onValueChange={(v) => updateScore(option.id, c.id, Array.isArray(v) ? v[0] : v)}
                                />
                              </div>
                            );
                          })}
                        </CardContent>
                      )}
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Criteria */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Critérios &amp; Pesos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Novo critério (ex: Custo, Risco, Tempo...)"
              value={newCriterionName}
              onChange={(e) => setNewCriterionName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCriterion()}
              className="flex-1"
            />
            <Button onClick={addCriterion} variant="outline" disabled={!newCriterionName.trim()}>
              Adicionar Critério
            </Button>
          </div>
          {criteria.length > 0 && (
            <>
              <Separator />
              {criteria.map((c) => (
                <div key={c.id} className="flex items-center gap-4">
                  <div className="w-36 shrink-0">
                    <span className="text-sm font-medium truncate block">{c.name}</span>
                  </div>
                  <button
                    onClick={() => togglePolarity(c.id)}
                    title={c.polarity === "positive" ? "Clique para tornar negativo" : "Clique para tornar positivo"}
                    className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                      c.polarity === "positive"
                        ? "border-emerald-400 text-emerald-600 bg-emerald-50 hover:bg-emerald-100"
                        : "border-red-400 text-red-600 bg-red-50 hover:bg-red-100"
                    }`}
                  >
                    {c.polarity === "positive" ? "+ positivo" : "− negativo"}
                  </button>
                  <div className="flex-1 space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Peso</span>
                      <span className="font-medium text-foreground">{c.weight}/10</span>
                    </div>
                    <Slider
                      min={1}
                      max={10}
                      step={1}
                      value={[c.weight]}
                      onValueChange={(v) => updateWeight(c.id, Array.isArray(v) ? v[0] : v)}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive shrink-0"
                    onClick={() => removeCriterion(c.id)}
                  >
                    Remover
                  </Button>
                </div>
              ))}
            </>
          )}
        </CardContent>
      </Card>

      {/* Results */}
      {scored.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Resultados</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[...scored]
              .sort((a, b) => b.total - a.total)
              .map((option, rank) => {
                const verdict = getVerdict(option.total);
                return (
                  <div key={option.id} className="flex items-center gap-3">
                    <span className="text-muted-foreground text-sm w-5 text-center">
                      {rank === 0 ? "🥇" : rank === 1 ? "🥈" : rank === 2 ? "🥉" : `${rank + 1}.`}
                    </span>
                    <span className="font-medium text-sm flex-1">{option.name}</span>
                    <div className="flex items-center gap-2 w-48">
                      <Progress value={option.total} className="h-1.5 flex-1" />
                      <span className="text-xs font-mono w-12 text-right">
                        {option.total.toFixed(1)}%
                      </span>
                    </div>
                    <Badge variant="outline" className="text-xs shrink-0">
                      {verdict.emoji} {verdict.label}
                    </Badge>
                  </div>
                );
              })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
