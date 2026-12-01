import Box, { BoxProps } from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container, { ContainerProps } from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import { ThemeProvider, useTheme } from "@mui/material/styles";
import React, { useEffect } from "react";
import { useNavigate } from "react-router";
import { ConditionalWrapper } from "../../components/ConditionalWrapper/ConditionalWrapper";
import { FariToolbarMaxWidth, Page } from "../../components/Page/Page";
import { PageMeta } from "../../components/PageMeta/PageMeta";
import { useLogger } from "../../contexts/InjectionsContext/hooks/useLogger";
import { useHighlight } from "../../hooks/useHighlight/useHighlight";
import { useTranslate } from "../../hooks/useTranslate/useTranslate";

export const HomeRoute: React.FC<{}> = () => {
  const navigate = useNavigate();
  const { t } = useTranslate();
  const logger = useLogger();
  const theme = useTheme();

  useEffect(() => {
    logger.track("view_home");
  }, []);

  return (
    <Page hideHeaderLogo maxWidth="100vw" sx={{ paddingTop: "2rem" }}>
      <PageMeta
        title={undefined}
        description={t("home-route.meta.description")}
      />
      <Box>
        <DarkBox linear px="2rem" mt="-2rem" pt="4rem">
          <Box sx={{ maxWidth: FariToolbarMaxWidth, margin: "0 auto" }}>
            <Box>
              <LightBox textAlign="left" py="2rem">
                <Container maxWidth="md">{renderHeading()}</Container>
              </LightBox>
            </Box>
          </Box>
        </DarkBox>
      </Box>
    </Page>
  );

  function renderHeading() {
    return (
      <Box display="flex" flexDirection="column" height="100%">
        <Typography
          variant="h3"
          component="h1"
          sx={{
            marginBottom: ".5rem",
            textAlign: "center",
            fontWeight: theme.typography.fontWeightBold,
            letterSpacing: "-0.035em",
          }}
        >
          Welcome back to the table
        </Typography>
        <Typography
          variant="subtitle1"
          component="h2"
          sx={{
            marginBottom: "2rem",
            textAlign: "center",
          }}
        >
          Pick up where you left off, or start a fresh scene.
        </Typography>
        <Box mb="1rem" display="flex">
          <Grid
            container
            spacing={2}
            alignItems="center"
            justifyContent={"center"}
          >
            <Grid item lg={6} xs={12}>
              <Button
                fullWidth
                variant="contained"
                color="primary"
                size="large"
                sx={{ height: "3rem" }}
                onClick={() => {
                  navigate("/play");
                  logger.track("home.start_online_game");
                }}
              >
                {t("home-route.header.cta")}
              </Button>
            </Grid>
            <Grid item lg={6} xs={12}>
              <Button
                fullWidth
                variant="outlined"
                color="primary"
                size="large"
                data-cy="home.play-offline"
                sx={{ height: "3rem" }}
                onClick={() => {
                  navigate("/play-offline");
                  logger.track("home.start_offline_game");
                }}
              >
                {t("home-route.play-offline.button")}
              </Button>
            </Grid>
          </Grid>
        </Box>
      </Box>
    );
  }
};

HomeRoute.displayName = "HomeRoute";
export default HomeRoute;

type ILightBoxProps = {
  children: JSX.Element;
  title?: JSX.Element | string;
  subTitle?: JSX.Element | string;
  imageSrcs?: Array<string>;
  textAlign?: string;
  maxWidth?: ContainerProps["maxWidth"];
} & Omit<BoxProps, "maxWidth" | "title">;

function LightBox(props: ILightBoxProps) {
  const {
    children,
    sx,
    maxWidth,
    title,
    subTitle,
    imageSrcs,
    textAlign,
    ...boxProps
  } = props;
  const theme = useTheme();

  const content = (
    <>
      {title && (
        <Typography
          variant="h3"
          component="h3"
          sx={{
            marginBottom: subTitle ? "1rem" : "3rem",
            textAlign: (textAlign as any) ?? "center",
            fontWeight: theme.typography.fontWeightBold,
            letterSpacing: "-0.035em",
          }}
        >
          {title}
        </Typography>
      )}
      {subTitle && (
        <Typography
          variant="h5"
          sx={{
            marginBottom: "3rem",
            textAlign: (textAlign as any) ?? "center",
            color: theme.palette.text.secondary,
          }}
        >
          {subTitle}
        </Typography>
      )}
      {children}
    </>
  );
  return (
    <Box
      sx={{
        label: "LightBox",
        ...sx,
      }}
    >
      <Box {...boxProps}>
        <ConditionalWrapper
          condition={maxWidth !== undefined}
          wrapper={(children) => {
            return (
              <Container maxWidth={maxWidth}>
                <>{children}</>
              </Container>
            );
          }}
        >
          {imageSrcs ? (
            <Grid container spacing={4}>
              <Grid item sm={12} lg={6}>
                {content}
              </Grid>
              <Grid item sm={12} lg={6} container spacing={2}>
                {imageSrcs.map((img) => {
                  return (
                    <Grid key={img} item xs={12} sm>
                      <Box
                        sx={{
                          background: `url(${img})`,
                          borderRadius: "4px",
                          boxShadow: theme.shadows[4],
                          backgroundSize: "cover",
                          minHeight: "300px",
                          width: "100%",
                          height: "100%",
                        }}
                      />
                    </Grid>
                  );
                })}
              </Grid>
            </Grid>
          ) : (
            content
          )}
        </ConditionalWrapper>
      </Box>
    </Box>
  );
}

function DarkBox(props: ILightBoxProps & { linear?: boolean }) {
  const { children, sx, linear, ...rest } = props;
  const highlight = useHighlight();

  return (
    <ThemeProvider theme={highlight.highlightTheme}>
      <LightBox
        sx={{
          ...sx,
          "label": "DarkBox",
          "background": linear
            ? highlight.linearBackground
            : highlight.radialBackground,
          "textAlign": "center",
          "color": highlight.highlightTheme.palette.text.primary,
          "& a": {
            color: highlight.highlightTheme.palette.text.primary,
          },
        }}
        {...rest}
      >
        {children}
      </LightBox>
    </ThemeProvider>
  );
}
