import { Composition } from "remotion";
import { AirPayHackathonQr } from "./AirPayHackathonQr";
import { AirPayGatewayAdminDemo, GATEWAY_ADMIN_DEMO_FRAMES } from "./AirPayGatewayAdminDemo";
import { AirPayInvestorPitch } from "./AirPayInvestorPitch";
import { AirPayMvpTestCompilation, MVP_TEST_COMPILATION_FRAMES } from "./AirPayMvpTestCompilation";

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="AirPayHackathonQr"
        component={AirPayHackathonQr}
        durationInFrames={720}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="AirPayInvestorPitch"
        component={AirPayInvestorPitch}
        durationInFrames={3480}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="AirPayGatewayAdminDemoPTBR"
        component={AirPayGatewayAdminDemo}
        durationInFrames={GATEWAY_ADMIN_DEMO_FRAMES}
        fps={30}
        width={1280}
        height={720}
      />
      <Composition
        id="AirPayMvpTestsPTBR"
        component={AirPayMvpTestCompilation}
        durationInFrames={MVP_TEST_COMPILATION_FRAMES}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ language: "pt-BR" }}
      />
      <Composition
        id="AirPayMvpTestsEN"
        component={AirPayMvpTestCompilation}
        durationInFrames={MVP_TEST_COMPILATION_FRAMES}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ language: "en-US" }}
      />
    </>
  );
};
