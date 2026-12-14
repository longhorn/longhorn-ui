import React, { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { connect } from 'dva'
import { Helmet } from 'react-helmet'
import { ConfigProvider } from 'antd'
import enUS from 'antd/lib/locale-provider/en_US'
import { Layout } from '../components'
import { classnames, config } from '../utils'
import { getClusterState, drawBadgedFavicon } from '../utils/favicon'

const { Header, Bread, Footer, styles } = Layout

let blur = (bl) => {
  return bl ? 'lh-blur' : ''
}

const App = ({ children, dispatch, location, app, volume }) => {
  const { menuPopoverVisible, isNavbar } = app
  const [faviconHref, setFaviconHref] = useState(config.logoSrc)
  const clusterState = getClusterState(volume.data)

  useEffect(() => {
    let cancelled = false
    if (clusterState) {
      drawBadgedFavicon(config.logoSrc, clusterState).then((href) => {
        if (!cancelled && href) {
          setFaviconHref(href)
        }
      })
    } else {
      setFaviconHref(config.logoSrc)
    }
    return () => {
      cancelled = true
    }
  }, [clusterState])

  const headerProps = {
    location,
    menuPopoverVisible,
    isNavbar,
    switchMenuPopover() {
      dispatch({ type: 'app/switchMenuPopver' })
    },
  }

  return (
    <ConfigProvider locale={enUS}>
      <div className={blur(app.blur)}>
        <Helmet>
          <title>Longhorn</title>
          <link rel="icon" href={faviconHref} type={faviconHref === config.logoSrc ? 'image/x-icon' : 'image/png'} />
        </Helmet>
        <div className={classnames(styles.layout, { [styles.fold]: true }, { [styles.withnavbar]: true })}>
          <div className={styles.main}>
            <Header {...headerProps} />
            <Bread location={location} />
            <div className={styles.container}>
              <div className={styles.content}>
                {children}
              </div>
            </div>
            <Footer />
          </div>
        </div>
      </div>
    </ConfigProvider>
  )
}

App.propTypes = {
  children: PropTypes.element.isRequired,
  app: PropTypes.object,
  volume: PropTypes.object,
  location: PropTypes.object,
  dispatch: PropTypes.func,
}

export default connect(({ app, volume, loading }) => ({ app, volume, loading: loading.models.app }))(App)

