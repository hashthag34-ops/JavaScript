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

  // Associer une icône et des styles CSS de couleur selon le type de KPI
  const getKpiStyle = (id) => {
    switch (id) {
      case "students":
        return {
          icon: <GraduationCap className="text-blue-600" size={28} />,
          bg: "bg-blue-50 border-blue-100",
          textColor: "text-blue-600"
        };
      case "teachers":
        return {
          icon: <Users className="text-purple-600" size={28} />,
          bg: "bg-purple-50 border-purple-100",
          textColor: "text-purple-600"
        };
      case "courses":
        return {
          icon: <BookOpen className="text-emerald-600" size={28} />,
          bg: "bg-emerald-50 border-emerald-100",
          textColor: "text-emerald-600"
        };
      default:
        return {
          icon: <Users className="text-gray-600" size={28} />,
          bg: "bg-gray-50 border-gray-100",
          textColor: "text-gray-600"
        };
    }
  };

  // Dégradé de couleurs pour les barres du graphique
  const COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899"];

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex items-center space-x-3 border-b pb-5">
          <div className="p-2 bg-blue-500 rounded-lg text-white">
            <BarChart3 size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Tableau de bord statistique</h1>
            <p className="text-sm text-gray-500">Vue d'ensemble et répartition des effectifs de l'établissement</p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500"></div>
            <span className="ml-3 text-gray-500 font-medium">Chargement des indicateurs...</span>
          </div>
        ) : (
          <>
            {/* KPI Summary Cards (Toujours visibles en haut, s'adaptent sur mobile) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {summary.map((item) => {
                const style = getKpiStyle(item.id);
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl shadow-sm border p-6 flex items-center justify-between transition-all duration-300 hover:shadow-md hover:-translate-y-1"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-gray-400 uppercase tracking-wider">{item.nom}</p>
                      <p className={`text-3xl font-extrabold ${style.textColor}`}>{item.nombre}</p>
                    </div>
                    <div className={`p-4 rounded-2xl ${style.bg}`}>
                      {style.icon}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Repartition Graphic Card */}
            <div className="bg-white rounded-2xl shadow-sm border p-6">
              <div className="mb-6">
                <h3 className="text-lg font-bold text-gray-800">Nombre d'étudiants par niveau</h3>
                <p className="text-sm text-gray-400">Comparaison de la taille des promotions d'étudiants</p>
              </div>

              <div className="w-100 h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis 
                      dataKey="nom" 
                      stroke="#9ca3af" 
                      fontSize={12}
                      tickLine={false} 
                    />
                    <YAxis 
                      stroke="#9ca3af" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip 
                      cursor={{ fill: '#f9fafb' }}
                      contentStyle={{ 
                        backgroundColor: "#fff", 
                        borderRadius: "12px", 
                        border: "1px solid #e5e7eb",
                        boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)"
                      }}
                    />
                    <Bar dataKey="nombre" radius={[8, 8, 0, 0]} maxBarSize={60}>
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