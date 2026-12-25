import wave,sys
from piper import PiperVoice, SynthesisConfig
v=PiperVoice.load(sys.argv[1]+'/fr_FR-siwis-medium.onnx')
T=["Il y a mille ans... le ciel s'est tu.","Séhra n'a gardé que du sable, et des épaves.","Je suis Naïa. La dernière Veilleuse.","Personne ne croyait au signal.","Il a prononcé mon nom.","Et l'Anneau s'est souvenu.","J'ai cru que quelqu'un venait me chercher.","C'était moi."]
for i,t in enumerate(T):
    with wave.open(f'{sys.argv[1]}/v{i}.wav','wb') as w: v.synthesize_wav(t,w,syn_config=SynthesisConfig(length_scale=1.22,noise_scale=.6,noise_w_scale=.8))
    with wave.open(f'{sys.argv[1]}/v{i}.wav') as w: print(i,round(w.getnframes()/w.getframerate(),2),w.getframerate(),t)
