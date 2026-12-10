import { Children, cloneElement, isValidElement } from 'react'
import { useAppSettings } from '../components/AppSettingsContext.jsx'
import { translateText } from './translations.js'

const translatableAttributes = [
  'aria-label',
  'aria-description',
  'alt',
  'description',
  'error',
  'errorMessage',
  'hint',
  'label',
  'message',
  'placeholder',
  'successMessage',
  'title',
  'aria-valuetext',
]

function localizeNode(node, language) {
  if (typeof node === 'string') return translateText(node, language)
  if (Array.isArray(node)) return node.map((child) => localizeNode(child, language))
  if (!isValidElement(node)) return node

  const props = {}
  for (const attribute of translatableAttributes) {
    if (typeof node.props[attribute] === 'string') {
      props[attribute] = translateText(node.props[attribute], language)
    }
  }

  if (node.props.children !== undefined) {
    props.children = Children.map(node.props.children, (child) => localizeNode(child, language))
  }

  return cloneElement(node, props)
}

function LocalizedContent({ children }) {
  const { language } = useAppSettings()

  return <>{Children.map(children, (child) => localizeNode(child, language))}</>
}

export default LocalizedContent
