"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Users, GraduationCap, BookOpen, BarChart3 } from "lucide-react";
import Layout from "@/component/admin/Layout";

export default function Statistiques() {
  const [summary, setSummary] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("/api/statistique");
        const data = await res.json();
        
        setSummary(data.summary || []);
        setChartData(data.repartitionEtudiants || []);
      } catch (error) {
        console.error("Erreur lors du chargement des statistiques:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Styles KPI alignés avec le thème GitHub Dark
  const getKpiStyle = (id) => {
    switch (id) {
      case "students":
        return {
          icon: <GraduationCap className="text-[#58a6ff]" size={26} />,
          bg: "bg-[rgba(56,139,253,0.12)] border-[rgba(58,139,253,0.25)]",
          textColor: "text-[#58a6ff]"
        };
      case "teachers":
        return {
          icon: <Users className="text-[#d2a8ff]" size={26} />,
          bg: "bg-[rgba(163,113,247,0.12)] border-[rgba(163,113,247,0.25)]",
          textColor: "text-[#d2a8ff]"
        };
      case "courses":
        return {
          icon: <BookOpen className="text-[#3fb950]" size={26} />,
          bg: "bg-[rgba(46,160,67,0.12)] border-[rgba(46,160,67,0.25)]",
          textColor: "text-[#3fb950]"
        };
      default:
        return {
          icon: <Users className="text-[#e3b341]" size={26} />,
          bg: "bg-[rgba(210,153,34,0.12)] border-[rgba(210,153,34,0.25)]",
          textColor: "text-[#e3b341]"
        };
    }
  };

  // Palette de couleurs GitHub Dark pour le graphique
  const COLORS = ["#58a6ff", "#d2a8ff", "#3fb950", "#e3b341", "#f85149"];

  return (
    <Layout>
      <div className="p-6 max-w-[1200px] mx-auto my-6 bg-[#0b0e14] text-[#f0f6fc] rounded-2xl border border-[rgba(255,255,255,0.08)] shadow-[0_20px_40px_rgba(0,0,0,0.6)] font-sans space-y-8">
        
        {/* Header */}
        <div className="flex items-center space-x-3 border-b border-[rgba(255,255,255,0.08)] pb-5">
          <div className="p-2.5 bg-gradient-to-r from-[#0084ff] to-[#006aff] rounded-xl text-white shadow-[0_4px_12px_rgba(0,132,255,0.25)]">
            <BarChart3 size={24} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[#f0f6fc]">Tableau de bord statistique</h1>
            <p className="text-xs text-[#8b949e]">Vue d'ensemble et répartition des effectifs de l'établissement</p>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 space-y-3">
            <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-[#0084ff]"></div>
            <span className="text-[#8b949e] text-sm font-medium">Chargement des indicateurs...</span>
          </div>
        ) : (
          <>
            {/* Cards KPI Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {summary.map((item) => {
                const style = getKpiStyle(item.id);
                return (
                  <div
                    key={item.id}
                    className="bg-[#161b22] border border-[rgba(255,255,255,0.08)] rounded-xl p-5 flex items-center justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[rgba(255,255,255,0.15)] shadow-sm"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider">{item.nom}</p>
                      <p className={`text-3xl font-bold ${style.textColor}`}>{item.nombre}</p>
                    </div>
                    <div className={`p-3.5 rounded-xl border ${style.bg}`}>
                      {style.icon}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Carte du Graphique */}
            <div className="bg-[#161b22] border border-[rgba(255,255,255,0.08)] rounded-xl p-6 shadow-sm">
              <div className="mb-6">
                <h3 className="text-base font-semibold text-[#f0f6fc]">Nombre d'étudiants par niveau</h3>
                <p className="text-xs text-[#8b949e]">Comparaison de la taille des promotions d'étudiants</p>
              </div>

              <div className="w-full h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis 
                      dataKey="nom" 
                      stroke="#8b949e" 
                      fontSize={12}
                      tickLine={false} 
                      axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                    />
                    <YAxis 
                      stroke="#8b949e" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip 
                      cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }}
                      contentStyle={{ 
                        backgroundColor: "#161b22", 
                        borderRadius: "8px", 
                        border: "1px solid rgba(255, 255, 255, 0.12)",
                        color: "#f0f6fc",
                        boxShadow: "0 10px 25px rgba(0,0,0,0.5)"
                      }}
                      itemStyle={{ color: "#58a6ff" }}
                    />
                    <Bar dataKey="nombre" radius={[6, 6, 0, 0]} maxBarSize={50}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}