import React, { useRef, useState, useEffect } from 'react'
import Webcam from 'react-webcam'

const FaceRecognition = () => {
  const webcamRef = useRef(null)
  const [recognitionResult, setRecognitionResult] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [knownPeople, setKnownPeople] = useState([])

  const [trainingMode, setTrainingMode] = useState(false)
  const [newPersonName, setNewPersonName] = useState('')
  const [trainingImages, setTrainingImages] = useState([])
  const [trainingProgress, setTrainingProgress] = useState(0)
  const [isTraining, setIsTraining] = useState(false)
  const [autoMode, setAutoMode] = useState(false)
  const intervalRef = useRef(null)

  // Capturar imagen para entrenamiento
  const captureTrainingImage = () => {
    if (trainingImages.length >= 10) {
      alert('Máximo 10 imágenes para entrenamiento')
      return
    }

    const imageSrc = webcamRef.current.getScreenshot()
    setTrainingImages(prev => [...prev, imageSrc])
    setTrainingProgress(((trainingImages.length + 1) / 10) * 100)
  }

  // Enviar imágenes para entrenar nueva persona
  const trainNewPerson = async () => {
    if (!newPersonName.trim()) {
      alert('Por favor ingresa un nombre')
      return
    }

    if (trainingImages.length < 3) {
      alert('Necesitas al menos 3 imágenes para entrenar')
      return
    }

    setIsTraining(true)
    try {
      const response = await fetch('/api/train', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          name: newPersonName,
          images: trainingImages.join('|||')
        })
      })

      const result = await response.json()
      if (result.success) {
        alert(`Persona "${newPersonName}" entrenada exitosamente!`)
        setTrainingMode(false)
        setNewPersonName('')
        setTrainingImages([])
        setTrainingProgress(0)
        fetchKnownPeople()
      } else {
        alert('Error en el entrenamiento: ' + result.message)
      }
    } catch (error) {
      console.error('Error:', error)
      alert('Error de conexión con el servidor')
    } finally {
      setIsTraining(false)
    }
  }

  // Capturar imagen para reconocimiento
  const capture = async () => {
    setIsProcessing(true)
    const imageSrc = webcamRef.current.getScreenshot()

    try {
      const response = await fetch('/api/recognize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          image: imageSrc,
          threshold: '0.75'
        })
      })

      const result = await response.json()
      setRecognitionResult(result)
    } catch (error) {
      console.error('Error:', error)
      setRecognitionResult({
        success: false,
        error: 'Error de conexión con el servidor'
      })
    } finally {
      setIsProcessing(false)
    }
  }

  // Obtener lista de personas conocidas
  const fetchKnownPeople = async () => {
    try {
      const response = await fetch('/api/people')
      const data = await response.json()
      setKnownPeople(data.people)
    } catch (error) {
      console.error('Error fetching known people:', error)
    }
  }

  // Modo automático
  const startAutoRecognition = () => {
    setAutoMode(true)
    intervalRef.current = setInterval(capture, 2000)
  }

  const stopAutoRecognition = () => {
    setAutoMode(false)
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }
  }

  useEffect(() => {
    fetchKnownPeople()

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  return (
    <div>
      <h1>Reconocimiento Facial en Tiempo Real</h1>

      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        {/* Webcam */}
        <div className="webcam-container">
          <Webcam
            audio={false}
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            width={640}
            height={480}
            videoConstraints={{
              width: 640,
              height: 480,
              facingMode: "user"
            }}
            style={{ borderRadius: '10px' }}
          />

          <div className="webcam-controls">
            {!trainingMode ? (
              <>
                <button
                  className="button button-primary"
                  onClick={capture}
                  disabled={isProcessing}
                >
                  {isProcessing ? 'Procesando...' : 'Reconocer Rostro'}
                </button>
                <button
                  className="button button-success"
                  onClick={() => setTrainingMode(true)}
                >
                  Entrenar Nueva Persona
                </button>
                <button
                  className={`button ${autoMode ? 'button-danger' : 'button-warning'}`}
                  onClick={autoMode ? stopAutoRecognition : startAutoRecognition}
                >
                  {autoMode ? 'Detener Auto' : 'Modo Auto'}
                </button>
              </>
            ) : (
               <>
                 <button
                   className="button button-primary"
                   onClick={captureTrainingImage}
                   disabled={trainingImages.length >= 10}
                 >
                   Capturar Imagen ({trainingImages.length}/10)
                 </button>
                 <button
                   className="button button-success"
                   onClick={trainNewPerson}
                   disabled={trainingImages.length < 3 || isTraining}
                 >
                   {isTraining ? 'Entrenando...' : 'Entrenar Persona'}
                 </button>
                 <button
                   className="button button-danger"
                   onClick={() => {
                     setTrainingMode(false)
                     setTrainingImages([])
                     setTrainingProgress(0)
                   }}
                 >
                   Cancelar
                 </button>
               </>
             )}
          </div>

          {/* Barra de progreso para entrenamiento */}
          {trainingMode && (
            <div style={{ marginTop: '10px' }}>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${trainingProgress}%` }}
                >
                  {trainingImages.length}/10 imágenes
                </div>
              </div>
              <p>Captura imágenes desde diferentes ángulos</p>
            </div>
          )}
        </div>

        {/* Panel derecho */}
        <div style={{ minWidth: '300px', flex: '1' }}>
          {/* Formulario para nuevo registro */}
          {trainingMode && (
            <div className="training-panel">
              <h3>🆕 Entrenar Nueva Persona</h3>
              <input
                type="text"
                className="input-field"
                placeholder="Nombre de la persona"
                value={newPersonName}
                onChange={(e) => setNewPersonName(e.target.value)}
              />
              <p>Imágenes capturadas: {trainingImages.length}</p>
              <div style={{ color: trainingImages.length < 3 ? 'red' : 'green' }}>
                Mínimo 3 imágenes requeridas
              </div>
            </div>
          )}

          {/* Resultados del reconocimiento */}
          <div className="results-panel">
            <h3>🔍 Resultados</h3>

            {isProcessing && <p>Procesando imagen...</p>}

            {recognitionResult && (
              <div>
                <p>Rostros detectados: {recognitionResult.faces_detected}</p>

                {recognitionResult.recognitions.map((recognition, index) => (
                  <div
                    key={index}
                    className={`recognition-result ${
                      recognition.name !== 'Desconocido' ? 'recognized' : 'unknown'
                    }`}
                  >
                    <strong>👤 {recognition.name}</strong>
                    <br />
                    📊 Confianza: {(recognition.confidence * 100).toFixed(2)}%
                    {recognition.name === 'Desconocido' && (
                      <div>
                        <button
                          className="button button-warning"
                          onClick={() => {
                            setTrainingMode(true)
                            setNewPersonName('')
                          }}
                          style={{ marginTop: '5px' }}
                        >
                          Entrenar esta persona
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lista de personas conocidas */}
      <div style={{ marginTop: '20px' }}>
        <h3>📋 Personas Conocidas en el Sistema</h3>
        <button
          className="button button-primary"
          onClick={fetchKnownPeople}
        >
          🔄 Actualizar Lista
        </button>
        {knownPeople.length === 0 ? (
          <p>No hay personas registradas aún</p>
        ) : (
           <div className="people-grid">
             {knownPeople.map((person, index) => (
               <div key={index} className="person-card">
                 👤 {person}
               </div>
             ))}
           </div>
         )}
      </div>

      {/* Miniaturas de imágenes capturadas para entrenamiento */}
      {trainingMode && trainingImages.length > 0 && (
        <div style={{ marginTop: '20px' }}>
          <h4>Imágenes Capturadas:</h4>
          <div className="thumbnails-grid">
            {trainingImages.map((img, index) => (
              <img
                key={index}
                src={img}
                alt={`Training ${index + 1}`}
                className="thumbnail"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default FaceRecognition