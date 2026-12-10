import { useUbicacion } from "@/context/UbicacionContext";
import { useLocalSearchParams } from "expo-router";
import * as Speech from "expo-speech";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  FlatList,
  Image,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const videoUrl =
  "https://cuauhtemocqro-my.sharepoint.com/personal/ismarquez_ucq_edu_mx/_layouts/15/embed.aspx?UniqueId=6564616f-87a8-47a4-969a-b21ac2772b96&embed=%7B%22ust%22%3Atrue%2C%22hv%22%3A%22CopyEmbedCode%22%7D&referrer=StreamWebApp&referrerScenario=EmbedDialog.Create";

interface Asset {
  id: number;
  nombre: string;
  tipo: string;
  ubicacion: string;
}

interface clases {
  id: number;
  nombre: string;
  descripcion: string;
  colorStr: string;
  assets: Asset[];
}

interface nombreCurso {
  id: number;
  nombre: string;
  colorStr: string;
}

const DetalleClase = () => {
  const { id } = useLocalSearchParams();
  const [clases, setClases] = useState<clases[]>([]);
  const [nombre, setNombre] = useState<nombreCurso[]>([]);
  const [cargando, setCargando] = useState(true);
  const { ubicacion } = useUbicacion();
  const [estaLeyendo, setEstaLeyendo] = useState(false);

  // --- NUEVOS ESTADOS PARA EDICIÓN ---
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nombreEditado, setNombreEditado] = useState("");
  const [descripcionEditada, setDescripcionEditada] = useState("");
  const [assetsEditados, setAssetsEditados] = useState<Asset[]>([]);
  const [guardando, setGuardando] = useState(false);

  // --- FUNCIONES DE VOZ ---
  const hablar = async (textoNuevo: string) => {
    await Speech.stop();
    setEstaLeyendo(true);

    setTimeout(() => {
      Speech.speak(textoNuevo, {
        language: "es-ES",
        pitch: 1.0,
        rate: 1.0,
        onDone: () => setEstaLeyendo(false),
        onError: () => setEstaLeyendo(false),
      });
    }, 100);
  };

  const detener = () => {
    Speech.stop();
    setEstaLeyendo(false);
  };

  // --- FUNCIONES DE EDICIÓN Y GUARDADO ---
  const iniciarEdicion = (item: clases) => {
    detener(); // Detiene la lectura si estaba activa
    setEditandoId(item.id);
    setNombreEditado(item.nombre);
    // Reemplazamos '@' por saltos de línea reales para editar cómodamente
    setDescripcionEditada(
      item.descripcion ? item.descripcion.replace(/@/g, "\n") : "",
    );
    // Clonamos los assets para editarlos sin mutar el estado original
    setAssetsEditados(
      item.assets ? JSON.parse(JSON.stringify(item.assets)) : [],
    );
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setNombreEditado("");
    setDescripcionEditada("");
    setAssetsEditados([]);
  };

  const actualizarUrlAsset = (assetId: number, nuevaUrl: string) => {
    setAssetsEditados((prev) =>
      prev.map((a) => (a.id === assetId ? { ...a, ubicacion: nuevaUrl } : a)),
    );
  };

  const guardarCambios = async (claseId: number) => {
    setGuardando(true);
    // Volvemos a convertir los saltos de línea a '@' si tu BD lo requiere así
    const descripcionFormateada = descripcionEditada.replace(/\n/g, "@");

    try {
      // Ajusta la ruta (/detalleclase/ o /clases/) según cómo esté configurada tu API
      const response = await fetch(`${ubicacion}/detalleclase/${claseId}`, {
        method: "PUT", // O "PATCH", dependiendo de tu backend
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nombre: nombreEditado,
          descripcion: descripcionFormateada,
          assets: assetsEditados,
        }),
      });

      if (!response.ok) {
        throw new Error("Error al guardar en el servidor");
      }

      // Actualizamos la vista local con los nuevos datos
      setClases((prevClases) =>
        prevClases.map((c) =>
          c.id === claseId
            ? {
                ...c,
                nombre: nombreEditado,
                descripcion: descripcionFormateada,
                assets: assetsEditados,
              }
            : c,
        ),
      );

      setEditandoId(null);
      if (Platform.OS === "web") {
        window.alert("Cambios guardados correctamente");
      } else {
        Alert.alert("Éxito", "Cambios guardados correctamente");
      }
    } catch (error) {
      console.error("Error guardando:", error);
      if (Platform.OS === "web") {
        window.alert("No se pudieron guardar los cambios");
      } else {
        Alert.alert("Error", "No se pudieron guardar los cambios");
      }
    } finally {
      setGuardando(false);
    }
  };

  // --- CARGA INICIAL ---
  useEffect(() => {
    if (id) {
      fetch(`${ubicacion}/cursoclasenombre/${id}`)
        .then((res) => res.json())
        .then((data: nombreCurso[]) => setNombre(data))
        .catch((err) => console.error(err));

      fetch(`${ubicacion}/detalleclase/${id}`)
        .then((res) => res.json())
        .then((data: clases[]) => setClases(data))
        .catch((err) => console.error(err))
        .finally(() => setCargando(false));
    }
  }, [id]);

  if (cargando) return <ActivityIndicator className="flex-1" size="large" />;
  if (clases.length === 0) {
    return (
      <View>
        <Text className="text-gray-400 italic text-sm">
          No hay contenido para esta clase.
        </Text>
      </View>
    );
  }

  const rederContent = (tipo_contenido: string, url: string) => {
    switch (tipo_contenido) {
      case "GSheets":
        return (
          <View>
            <iframe src={url} width="100%" height="400px"></iframe>
          </View>
        );
      case "Imagen":
        return (
          <View>
            <Image
              source={{ uri: url }}
              style={{ width: "100%", height: 300 }}
              resizeMode="contain"
            />
          </View>
        );
      case "Pdf":
        return (
          <View>
            <iframe
              src={url}
              style={{ width: "100%", height: 600 }}
              title="Visor de PDF"
            />
          </View>
        );
      case "Video":
        if (Platform.OS === "web") {
          return (
            <View>
              <iframe
                src={url}
                width="100%"
                height="100%"
                style={{
                  border: "none",
                  maxWidth: "640px",
                  height: "360px",
                  alignSelf: "center",
                }}
                allowFullScreen
                title="Video SharePoint Web"
              />
            </View>
          );
        }
        break;
      case "Sonido":
        if (Platform.OS === "web") {
          return (
            <View>
              <iframe
                src={url}
                width="100%"
                height="100%"
                style={{ border: "none", maxWidth: "640px", height: "360px" }}
                allow="autoplay"
              />
            </View>
          );
        }
        break;
      default:
        return <View />;
    }
  };

  return (
    <View className="flex-1 px-4 pt-3">
      <Text className="text-white font-semibold text-lg mb-2">
        {nombre?.[0]?.nombre ?? "Título"}
        {" -> "}
        {clases?.[0]?.nombre ?? "Título"}
      </Text>

      <FlatList
        className="flex flex-1 px-4"
        data={clases}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          const enEdicion = editandoId === item.id;

          return (
            <View className="mt-3 mb-6 p-3 border border-gray-700 rounded-lg">
              {/* BARRA DE BOTONES SUPERIOR */}
              <View style={styles.filaBotones}>
                {/* Botón de Voz (solo visible si no se está editando) */}
                {!enEdicion && item.descripcion ? (
                  <View style={styles.botones}>
                    {!estaLeyendo ? (
                      <Button
                        title="Leer en voz alta"
                        color="green"
                        onPress={() =>
                          hablar(item.descripcion.replace(/@/g, "\n"))
                        }
                      />
                    ) : (
                      <Button
                        title="Detener lectura"
                        color="red"
                        onPress={detener}
                      />
                    )}
                  </View>
                ) : null}

                {/* Botón de Editar (solo en Web o donde decidas permitirlo) */}
                {Platform.OS === "web" && !enEdicion && (
                  <View style={styles.botones}>
                    <Button
                      title="Editar contenido"
                      color="green"
                      onPress={() => iniciarEdicion(item)}
                    />
                  </View>
                )}
              </View>

              {/* CONTENIDO: MODO EDICIÓN VS MODO LECTURA */}
              {enEdicion ? (
                <View style={styles.contenedorEdicion}>
                  <Text style={styles.labelEdicion}>Título de la clase:</Text>
                  <TextInput
                    style={styles.input}
                    value={nombreEditado}
                    onChangeText={setNombreEditado}
                    placeholder="Nombre de la clase"
                  />

                  <Text style={styles.labelEdicion}>
                    Descripción / Contenido:
                  </Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={descripcionEditada}
                    onChangeText={setDescripcionEditada}
                    multiline
                    numberOfLines={6}
                    placeholder="Escribe el contenido aquí..."
                  />

                  {/* Edición de URLs de los recursos multimedia */}
                  {assetsEditados.map((asset, index) => (
                    <View key={asset.id} style={{ marginTop: 10 }}>
                      <Text style={styles.labelEdicion}>
                        URL recurso {index + 1} ({asset.tipo}):
                      </Text>
                      <TextInput
                        style={styles.input}
                        value={asset.ubicacion}
                        onChangeText={(texto) =>
                          actualizarUrlAsset(asset.id, texto)
                        }
                        placeholder="https://..."
                      />
                    </View>
                  ))}

                  {/* Botones Guardar / Cancelar */}
                  <View style={styles.filaBotones}>
                    <View style={styles.botones}>
                      <Button
                        title={guardando ? "Guardando..." : "Guardar cambios"}
                        color="#16a34a"
                        disabled={guardando}
                        onPress={() => guardarCambios(item.id)}
                      />
                    </View>
                    <View style={styles.botones}>
                      <Button
                        title="Cancelar"
                        color="#dc2626"
                        disabled={guardando}
                        onPress={cancelarEdicion}
                      />
                    </View>
                  </View>
                </View>
              ) : (
                <>
                  <Text
                    style={{
                      color: item.colorStr,
                      fontSize: 20,
                      marginTop: 10,
                    }}
                    className="text-justify"
                  >
                    {item.descripcion
                      ? item.descripcion.replace(/@/g, "\n")
                      : null}
                  </Text>
                  <Text>{"\n"}</Text>

                  {item.assets.length > 0
                    ? item.assets.map((asset) => (
                        <View key={asset.id}>
                          {asset.ubicacion && asset.ubicacion.trim() !== ""
                            ? rederContent(asset.tipo, asset.ubicacion)
                            : null}
                          <Text>{"\n"}</Text>
                        </View>
                      ))
                    : null}
                </>
              )}
            </View>
          );
        }}
      />
    </View>
  );
};

export default DetalleClase;

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: "center" },
  texto: { fontSize: 16, marginBottom: 20 },
  filaBotones: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
    flexWrap: "wrap",
  },
  botones: {
    alignSelf: "flex-start",
    borderRadius: 8,
    overflow: "hidden",
  },
  contenedorEdicion: {
    marginTop: 15,
    backgroundColor: "#1f2937",
    padding: 15,
    borderRadius: 8,
  },
  labelEdicion: {
    color: "#e5e7eb",
    fontWeight: "bold",
    marginBottom: 5,
    marginTop: 10,
  },
  input: {
    backgroundColor: "#000000",
    color: "#55E620",
    padding: 10,
    borderRadius: 6,
    fontSize: 16,
  },
  textArea: {
    minHeight: 620,
    textAlignVertical: "top",
  },
});
