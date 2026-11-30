import { useUbicacion } from "@/context/UbicacionContext";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";

interface clases {
  id: number;
  nombre: string;
  colorStr: string;
}

interface nombreCurso {
  id: number;
  nombre: string;
  colorStr: string;
}

const ClasesScreen = () => {
  const { id } = useLocalSearchParams();
  const [clases, setClases] = useState<clases[]>([]);
  const [nombre, setNombre] = useState<nombreCurso[]>([]);
  const [cargando, setCargando] = useState(true);
  const { ubicacion, cambiarUbicacion } = useUbicacion();

  //Llamada a la base de datos
  useEffect(() => {
    if (id) {
      fetch(`${ubicacion}/cursonombre/${id}`)
        .then((res) => res.json())
        .then((data: nombreCurso[]) => {
          setNombre(data);
        })
        .catch((err) => console.error(err))
        .finally(() => setCargando(false));
    }

    if (id) {
      fetch(`${ubicacion}/clases/${id}`)
        .then((res) => res.json())
        .then((data: clases[]) => {
          setClases(data);
        })
        .catch((err) => console.error(err))
        .finally(() => setCargando(false));
    }
  }, [id]);

  if (cargando) return <ActivityIndicator className="flex-1" size="large" />;
  if (clases.length === 0) {
    return (
      <View>
        <Text className="text-gray-400 italic text-sm">
          No hay clases para este curso.
        </Text>
      </View>
    );
  }
  //console.log('Clases cargada:', clases);

  return (
    <>
      <View className="flex-1 px-4 pt-3">
        <Text className="text-white font-semibold text-lg mb-2">
          {nombre?.[0]?.nombre ?? "Título"}
        </Text>
        <FlatList
          data={clases}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <View className="mt-3">
              <Pressable
                key={item.id}
                style={{ backgroundColor: item.colorStr }}
                className="bg-indigo-50 p-3 rounded-lg mb-2 flex-row justify-between items-center active:opacity-70"
                onPress={() =>
                  router.push({
                    pathname: "/DetalleClase", // Ruta de destino
                    params: { id: item.id }, // ID individual del curso seleccionado
                  })
                }
              >
                <Text className="text-gray-800 font-medium text-base">
                  {item.nombre}
                </Text>
                <Text className="text-indigo-600 text-xs font-semibold">
                  Ver →
                </Text>
              </Pressable>
            </View>
          )}
        />
      </View>
    </>
  );
};

export default ClasesScreen;
